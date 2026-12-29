import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
import semanticRelease from 'semantic-release';
import { packageExtension } from './package.mjs';

const { GITHUB_REF, GITHUB_EVENT_NAME, GITHUB_SHA, GITHUB_OUTPUT, VERSION } = process.env;
assert.equal(GITHUB_EVENT_NAME, 'push');
assert.equal(GITHUB_REF, 'refs/heads/release');
const mode = process.argv[2];
assert(['--dry-run', '--publish'].includes(mode));
const dryRun = mode === '--dry-run';

// Run before semantic-release creates a tag. The second pass must agree with
// the dry run, and must use the exact candidate that Chromium just loaded.
function verifyRelease(_, { lastRelease, nextRelease }) {
  assert.equal(nextRelease.gitHead, GITHUB_SHA, 'The release commit changed');
  assert(lastRelease.version, 'Missing baseline tag');
  if (lastRelease.version === '0.2.0') assert.equal(nextRelease.version, '0.3.0');
  if (!dryRun) {
    assert.equal(nextRelease.version, VERSION, 'The release version changed');
    packageExtension({ version: VERSION, verify: true });
  }
}

const result = await semanticRelease({
  branches: ['release'],
  dryRun,
  plugins: [
    '@semantic-release/commit-analyzer',
    '@semantic-release/release-notes-generator',
    { verifyRelease },
    ['@semantic-release/github', {
      assets: dryRun ? [] : [`dist/tube-agenda-${VERSION}.zip`, 'dist/SHA256SUMS'],
      successCommentCondition: false,
      failCommentCondition: false,
      releasedLabels: false,
    }],
  ],
});
const version = result?.nextRelease?.version;
if (dryRun && version) appendFileSync(GITHUB_OUTPUT, `version=${version}\n`);
if (!dryRun) assert.equal(version, VERSION, 'No matching release published');
