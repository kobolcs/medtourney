# Contributing to MedTourney

MedTourney helps players discover European chess tournaments. Bug reports, data corrections and focused improvements are welcome.

## Report a problem

Search existing issues first. Include the tournament link or search URL, expected and actual behavior, and your browser/device when relevant. Remove personal data from screenshots and logs. A missing tournament and an incorrect tournament are different problems: include the source event page in either case.

## Develop locally

Use Node.js 24 as specified in `.nvmrc`. Python dependencies are needed for scraper changes; follow the README and `requirements-dev.txt`.

```bash
npm ci
npm run dev
```

See [README.md](README.md) for the application URL and [TESTING.md](TESTING.md) for test setup. Repository conventions are documented in [CLAUDE.md](CLAUDE.md).

## Submit a pull request

Create a feature or fix branch. Describe the player problem, the resulting behavior and how you verified it. Keep unrelated refactors separate. For UI changes, include desktop and phone screenshots and check keyboard access. For data changes, explain the source and verify the scraper does not silently drop events.

Run the relevant checks and record any checks you could not run:

```bash
npm run type-check
npm run lint
npm test
npm run build:vite
```

Do not include credentials, personal information, generated test reports or local environment files. Preserve existing licenses and source attribution. Maintainers review changes before merging to the default branch.
