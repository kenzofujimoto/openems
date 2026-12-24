# Contributing to OpenEMS

[Português](CONTRIBUTING.pt-BR.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security policy](SECURITY.md)

## Choose the right channel

- Use [Discussions](https://github.com/kenzofujimoto/openems-server/discussions) for questions, troubleshooting and early design proposals.
- [Open an issue](https://github.com/kenzofujimoto/openems-server/issues/new/choose) for a reproducible bug, a feature request or a correction to the guides. Search existing reports first.
- Report a suspected vulnerability through [private reporting](https://github.com/kenzofujimoto/openems-server/security/advisories/new). Keep credentials, device identifiers and real endpoint logs out of public issues.

For a first change, try a [good first issue](https://github.com/kenzofujimoto/openems-server/labels/good%20first%20issue). Ask before starting a large change so maintainers can discuss scope, compatibility and rollback with you.

## Develop locally

Fork the repository, clone your fork, and branch from an up-to-date `main`. Name branches `feature/…`, `fix/…`, `chore/…` or `experiment/…`. Use English identifiers and commits. Start with a failing regression test for behavior changes. Keep each commit focused, for example `fix(inventory): reset pagination after filtering`.

The CI environment uses Python 3.14 and Node.js 24. In an isolated Python environment, run the checks for your component and then the full suite before requesting review.

```sh
python -m pip install -r requirements-dev.txt
python -m ruff check app agent tools tests
python -m pytest -q tests/test_service.py tests/test_rules.py
npm ci --prefix web
npm run lint --prefix web
npm run typecheck --prefix web
npm run test:coverage --prefix web
npm run build --prefix web
cargo test --manifest-path agent-rs/Cargo.toml
```

See [CI](.github/workflows/ci.yml) for PostgreSQL, Redis, the native agent, service installation and coverage requirements. Use disposable Windows machines for MSI, DNS, USB and application control tests. Record the environment, rollback and any skipped scenarios. Use synthetic data for screenshots.

## Improve the documentation

Edit both language editions in [docs/manual](docs/manual/). Keep executable examples aligned, translate captions and preserve existing routes. Add the navigation entries in `mkdocs.yml` and English path in `docs/guide_routes.py`. Use the [documentation workflow](.github/workflows/manual.yml) to check the same build locally.

```sh
python -m pip install -r requirements-docs.txt
python -m mkdocs build --strict --site-dir .venv/guide
python -m mkdocs serve
```

## Submit a pull request

1. Open a draft against `main`. Link the issue and describe the problem, the smallest change that solves it, and the risks.
2. Complete the [review checklist](.github/pull_request_template.md). Describe how older agents interpret new fields. Include migrations, rollback and sanitized evidence where relevant.
3. Request review after checks pass. Resolve comments and rerun affected tests. Keep secrets, production data, private keys and signed customer packages out of commits and artifacts.
4. Review generated code as carefully as handwritten code. You are responsible for every submitted change. Only contribute material you may distribute under the [MIT license](LICENSE).
