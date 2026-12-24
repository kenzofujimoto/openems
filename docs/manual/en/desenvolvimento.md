# Set up a development environment

Clone the [repository](https://github.com/kenzofujimoto/openems-server) and start each block at the project root. To explore the interface alone, use the [local simulator](inicio.md). For component changes, choose the checks below and consult [CI](https://github.com/kenzofujimoto/openems-server/blob/main/.github/workflows/ci.yml) for the full suite.

## Server and policies

Use a virtual environment with Python 3.14, the version used by CI. The API lives in `app/`. The `agent/` directory contains the Python reference implementation. These quick tests cover the service and assignment rules.

```bash
python -m pip install -r requirements-dev.txt
python -m ruff check app agent tools tests
python -m pytest -q tests/test_service.py tests/test_rules.py
```

Integration tests also use PostgreSQL, Redis, Chromium, the compiled console, and the native agent. Keep test databases separate from operational data. If a run skips tests, the corresponding integrations remain unverified.

## Console

Use Node.js 24 and npm. The React and TypeScript source is under `web/src/`. For a visible change, check keyboard navigation, mobile widths, loading states, errors, and empty lists.

```bash
npm ci --prefix web
npm run lint --prefix web
npm run typecheck --prefix web
npm run test:coverage --prefix web
npm run build --prefix web
```

## Native agent

With Rust, rustfmt, and Clippy installed, run the agent checks in `agent-rs/`.

```bash
cd agent-rs
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
cd ..
```

For tests that install the MSI or change Windows policies, use a [disposable VM](https://github.com/kenzofujimoto/openems-server/blob/main/docs/vm-acceptance-guide.md) and verify restoration of the baseline. Unit tests alone cannot establish enforcement on a real device.

## Documentation

Use the Python development environment. Portuguese pages live in `docs/manual/`. English pages use the same filenames in `docs/manual/en/`. Update both files together and keep executable examples in sync.

```bash
python -m pip install -r requirements-docs.txt
python -m pytest -q tests/test_manual.py tests/test_guide_languages.py
python -m mkdocs build --strict
python -m mkdocs serve
```

Open the address printed by MkDocs. Switch languages on the same page, search for a term, and check links, images, and captions. Press **Ctrl+C** to stop the server. Local builds leave GitHub Pages unchanged.

When [submitting your change](contribuicao.md), list the checks that passed and those that still require another environment.
