import { execFileSync } from 'node:child_process';

// The first public release predates this rule. Ignore actual merge commits,
// including GitHub's temporary merge commit on a pull request.
const history = execFileSync('git', [
  'log', '--no-merges', '--format=%s', 'v0.3.0..HEAD',
], { encoding: 'utf8' });
const subjects = history.split('\n').slice(0, -1);
if (process.env.PR_TITLE) subjects.push(process.env.PR_TITLE);

const conventional = /^(build|chore|ci|docs|feat|fix|perf|refactor|revert|style|test)(\([^()\r\n]+\))?: \S.*$/;
for (const subject of subjects) {
  if (!conventional.test(subject)) {
    console.error('Expected a Conventional Commit such as "fix(calendar): handle drafts". See AGENTS.md.');
    console.error(JSON.stringify(subject));
    process.exitCode = 1;
  }
}
