# TubeAgenda

## Commits and releases

- Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for every commit and pull request title. Write a short imperative summary in English. Use `type: description` or `type(scope): description`, for example `fix(calendar): skip undated drafts when checking a month`.
- Use `fix` or `perf` for a patch and `feat` for a minor release. For a major release include a `BREAKING CHANGE: description` footer so the configured analyzer detects it.
- Use `build`, `chore`, `ci`, `docs`, `refactor`, `revert`, `style` or `test` for other changes. Keep unrelated changes in separate commits.
- Run `npm run check` and merge through a passing pull request. Preserve the release type when squashing.
- Let semantic-release calculate versions, create tags and publish GitHub Releases from checked commits promoted from `main` to `release`. Never manually tag a release or replace an existing release asset.
