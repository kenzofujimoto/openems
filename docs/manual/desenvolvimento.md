# Preparar o ambiente de desenvolvimento

Use um clone do [repositório](https://github.com/kenzofujimoto/openems-server) e execute cada bloco a partir da raiz. Para explorar apenas a interface, siga a [simulação local](inicio.md). Para alterar um componente, escolha as verificações abaixo e consulte o [CI](https://github.com/kenzofujimoto/openems-server/blob/main/.github/workflows/ci.yml) para a suíte completa.

## Servidor e políticas

Use um ambiente virtual com Python 3.14, a versão utilizada pelo CI. A API fica em `app/`. O diretório `agent/` contém a implementação Python de referência. Estes testes rápidos cobrem o serviço e a atribuição de regras.

```bash
python -m pip install -r requirements-dev.txt
python -m ruff check app agent tools tests
python -m pytest -q tests/test_service.py tests/test_rules.py
```

Os testes de integração também usam PostgreSQL, Redis, Chromium, o console compilado e o agente nativo. Isole as bases de teste das bases operacionais. Uma execução com testes ignorados não confirma o comportamento das integrações ausentes.

## Console

Use Node.js 24 e npm. O código React e TypeScript fica em `web/src/`. Para uma mudança visível, confira a navegação por teclado, a largura de celular e os estados de carregamento, erro e lista vazia.

```bash
npm ci --prefix web
npm run lint --prefix web
npm run typecheck --prefix web
npm run test:coverage --prefix web
npm run build --prefix web
```

## Agente nativo

Com o Rust, o rustfmt e o Clippy instalados, execute as verificações do agente em `agent-rs/`.

```bash
cd agent-rs
cargo fmt --check
cargo clippy --locked --all-targets -- -D warnings
cargo test --locked
cd ..
```

Para testes que instalam o MSI ou alteram políticas do Windows, use uma [VM descartável](https://github.com/kenzofujimoto/openems-server/blob/main/docs/vm-acceptance-guide.md) e confira a restauração do estado inicial. A execução dos testes unitários não cobre o efeito dos controles em um dispositivo real.

## Manual

Use o ambiente Python de desenvolvimento. Os arquivos em português ficam em `docs/manual/`. A edição em inglês usa os mesmos nomes em `docs/manual/en/`. Edite os dois arquivos correspondentes e mantenha os exemplos executáveis sincronizados.

```bash
python -m pip install -r requirements-docs.txt
python -m pytest -q tests/test_manual.py tests/test_guide_languages.py
python -m mkdocs build --strict
python -m mkdocs serve
```

Abra o endereço impresso pelo MkDocs. Alterne o idioma na mesma página, pesquise um termo e confira links, imagens e legendas. Use **Ctrl+C** para encerrar. A compilação local não publica no GitHub Pages.

Ao [enviar a mudança](contribuicao.md), informe quais verificações passaram e quais dependem de outro ambiente.
