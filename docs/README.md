# Documentação do OpenEMS

[Início rápido](../README.md) · [Contribuição](../CONTRIBUTING.md) · [Política de segurança](../SECURITY.md)

## Manual do administrador

O [manual ilustrado](https://kenzofujimoto.github.io/openems-server/) reúne os procedimentos para a prévia do painel e o agente Windows 1.0.0. Comece por [grupos e dispositivos](manual/grupos.md). Acompanhe os testes de [bloqueio do YouTube](manual/youtube.md) e [categorias com exceção](manual/categorias.md). Para integrar chamados, consulte o [contrato de automação com aprovação](automation.md).

O conteúdo público fica em [manual/](manual/index.md). Em um ambiente virtual, execute `python -m pip install -r requirements-docs.txt` e `python -m mkdocs serve` na raiz do repositório. Verifique a navegação em `http://127.0.0.1:8000/openems-server/`. O workflow [Administration guide](../.github/workflows/manual.yml) valida o site em pull requests e publica no GitHub Pages após alterações do manual na `main`.

## Instalar e homologar

| Quero… | Onde consultar |
| --- | --- |
| Executar o servidor e abrir o painel | [README do projeto](../README.md) |
| Preparar um piloto nesta máquina Windows | [Piloto local](local-windows-pilot.md) |
| Testar USB e WDAC em uma VM Windows descartável | [Guia de VM](vm-acceptance-guide.md) |
| Repetir os testes de USB e navegadores em outra máquina | [Aceite na segunda máquina](second-machine-acceptance.md) |
| Instalar o agente nativo em Linux | [Suporte Linux](../deploy/linux/SUPPORT.md) |
| Preparar o pacote e revisar os requisitos no macOS | [Suporte macOS](../deploy/macos/SUPPORT.md) |

## Entender políticas e componentes

| Quero… | Onde consultar |
| --- | --- |
| Entender o filtro web e a compatibilidade com FortiGuard | [Filtro web e compatibilidade](web-filter-compatibility.md) |
| Definir precedência entre regras de domínio | [Regras ordenadas de domínio](ordered-domain-rules.md) |
| Aplicar e testar Permitir, Bloquear e Monitorar | [Contrato das ações web](web-filter-actions-contract.md) · [Roteiro de aceite](web-filter-actions-acceptance.md) |
| Conferir a origem, as licenças e a cobertura de categorias | [Auditoria de fontes](category-source-audit.md) |
| Desenvolver a extensão opcional para Chrome e Firefox | [Extensão e integração com o agente](../browser-extension/README.md) |
| Ler as interfaces observadas no protocolo EMS | [Especificação de interoperabilidade](reference/SPEC-INTEROP.md) |
| Consultar o agente Python de referência | [Agente de referência](../agent/README.md) |

## Acompanhar validação e mudanças

- [Roadmap desktop](history/plans/roadmap-v2.md) reúne as fases e o escopo do projeto.
- [Matriz de aceite](../ACCEPTANCE.md) e [handoff técnico](../HANDOFF.md) registram o histórico. Acompanhe a validação do candidato Windows no [PR #13](https://github.com/kenzofujimoto/openems-server/pull/13).
- [Checkpoints anteriores do handoff](history/handoff-through-2026-11-17.md) preservam as rodadas e recuperações anteriores à retomada atual.
- [Ferramentas e gates de segurança](security-tooling.md) explica as verificações locais e no CI.

## Homologação Windows atual

O **1.0.0 RC2** passou nas [verificações automatizadas](../validation/windows-ci-bf380b2-review-2026-12-21.json). A [matriz de aceite](../ACCEPTANCE.md) separa os testes operacionais pendentes dos resultados de versões anteriores. A [recuperação isolada](../validation/windows-v1-rc2-recovery-2026-12-21.json) passou após reinício real. O [USB físico passou em 8/8](../validation/windows-v1-rc2-usb-attempt4-2026-12-22.json). No Edge, o agente passou em [5/5 cenários de SafeSearch](../validation/windows-v1-rc2-edge-attempt2-2026-12-22.json) e [9/9 de antiburla](../validation/windows-v1-rc2-edge-attempt3-2026-12-22.json). A [imagem atualizada do painel](../validation/windows-v1-rc2-panel-9703f56-2026-12-23.json) passou no ambiente isolado. O [piloto físico](../validation/windows-v1-rc2-pilot-2026-12-23.json) confirmou reinício, remoção e reinstalação com os mesmos dois bloqueios.

- Consulte o [recibo dos pacotes](../validation/windows-v1-rc2-candidate-2026-12-21.json) para conferir o MSI e a imagem original. Para a imagem atualizada, use o recibo do painel acima.
- Leia o [plano de lançamento](history/plans/windows-v1-release.md) e o [guia do piloto](local-windows-pilot.md) antes de alterar uma instalação.
- Os resultados de `ec50572` e do RC1 estão no [histórico de homologação](../ACCEPTANCE.md#histórico-do-rc1).
