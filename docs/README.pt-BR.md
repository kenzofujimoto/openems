# Documentação do OpenEMS

[English](README.md) · [Projeto](../README.pt-BR.md) · [Contribuir](../CONTRIBUTING.pt-BR.md) · [Relatar uma vulnerabilidade](../SECURITY.md)

Comece pelo [manual ilustrado de administração](https://kenzofujimoto.github.io/openems-server/pt-br/). Acompanhe uma máquina desde a [atribuição de grupo](manual/grupos.md) até o [inventário](manual/inventario.md). Teste o [bloqueio do YouTube](manual/youtube.md) e as [exceções de categoria](manual/categorias.md).

Código do manual · [English](manual/en/index.md) · [Português](manual/index.md)

## Operação e validação

| Tarefa | English | Português |
| --- | --- | --- |
| Preparar um piloto no Windows e planejar a recuperação | [EN](local-windows-pilot.md) | [PT-BR](local-windows-pilot.pt-BR.md) |
| Avaliar a instalação e a recuperação do Linux em VM | [EN](manual/en/linux.md) | [PT-BR](manual/linux.md) |
| Avaliar o modo de compatibilidade em um Mac de laboratório | [EN](manual/en/macos.md) | [PT-BR](manual/macos.md) |
| Testar USB e aplicativos em uma VM | [EN](vm-acceptance-guide.md) | [PT-BR](vm-acceptance-guide.pt-BR.md) |
| Comparar resultados de navegador e VM na segunda máquina | [EN](second-machine-acceptance.md) | [PT-BR](second-machine-acceptance.pt-BR.md) |
| Testar as ações web e o envio de eventos | [EN](web-filter-actions-acceptance.md) | [PT-BR](web-filter-actions-acceptance.pt-BR.md) |
| Simular, aprovar e confirmar um chamado | [EN](automation.md) | [PT-BR](automation.pt-BR.md) |
| Executar as verificações locais de segurança | [EN](security-tooling.md) | [PT-BR](security-tooling.pt-BR.md) |

Para Windows 1.0.0, verifique o [recibo da candidata](../validation/windows-v1-rc2-candidate-2026-12-21.json), a [imagem atualizada do servidor](../validation/windows-v1-rc2-panel-9703f56-2026-12-23.json), o [piloto físico](../validation/windows-v1-rc2-pilot-2026-12-23.json) e os [resultados do filtro web](../validation/console-web-pilot-2026-12-23.json). Confira a [matriz de aceite](../ACCEPTANCE.md) antes de repetir roteiros antigos com novos pacotes.

## Referências dos componentes

| Tarefa | English | Português |
| --- | --- | --- |
| Entender as interfaces do agente e do console | [EN](reference/SPEC-INTEROP.md) | [PT-BR](reference/SPEC-INTEROP.pt-BR.md) |
| Verificar a página de bloqueio HTTPS e a cadeia de confiança | [EN](reference/https-blockpage.md) | [PT-BR](reference/https-blockpage.pt-BR.md) |
| Selecionar uma política por local de rede | [EN](reference/network-locations.md) | [PT-BR](reference/network-locations.pt-BR.md) |
| Entender os avisos de sessão do Windows | [EN](reference/session-component.md) | [PT-BR](reference/session-component.pt-BR.md) |
| Definir a ordem das regras e importar CSV | [EN](ordered-domain-rules.md) | [PT-BR](ordered-domain-rules.pt-BR.md) |
| Comparar categorias e aplicar exceções | [EN](web-filter-compatibility.md) | [PT-BR](web-filter-compatibility.pt-BR.md) |

- [Contrato das ações web](web-filter-actions-contract.md) e [auditoria das fontes](category-source-audit.md)
- [Controle de aplicativos](reference/application-control.md) e [armazenamento USB](reference/usb-control.md)
- [Extensão](../browser-extension/README.md), [agente de referência](../agent/README.md) e [notas de laboratório](operations/LAB-CAPTURE.md)
- [Linux](../deploy/linux/SUPPORT.md) · [macOS](../deploy/macos/SUPPORT.md)

## Conferir o manual localmente

Na raiz do repositório, com o ambiente virtual Python ativo, rode os comandos abaixo. O [workflow de publicação](../.github/workflows/manual.yml) valida pull requests e publica a partir da branch principal.

```shell
python -m pip install -r requirements-docs.txt
python -m mkdocs serve
```

## Histórico e planos

Consulte o [roadmap atual](../ROADMAP.md), o [histórico de versões](../CHANGELOG.md) e a [retomada](../HANDOFF.md) para as decisões vigentes. Os relatórios e planos abaixo mantêm o idioma de origem e refletem as versões disponíveis na época.

- [Validação de navegadores](history/BROWSER-VALIDATION.md) · [Chrome e Firefox no Windows](history/host-browser-acceptance.md)
- [Revisão de segurança](security-review-2026-10-27.md) · [Investigação dos controles Windows](history/CODEX-FIX-BRIEF.md)
- [Correções do CI Windows](history/windows-ci-remediation.md) · [Retomadas anteriores](history/handoff-through-2026-11-17.md)

### Marcos do desktop

- [Roadmap desktop v2](history/plans/roadmap-v2.md)
- [Plano inicial de evolução](history/plans/improvement-plan.md)
- [Marcos do desktop](history/plans/desktop-roadmap-completion.md)
- [Escopo do painel](history/plans/panel-completion.md)
- [Escopo do servidor](history/plans/server-completion.md)
- [Escopo de Linux e macOS](history/plans/platform-support.md)
- [Revisão da candidata Windows](history/plans/windows-release-completion.md)
- [Plano da versão Windows 1.0](history/plans/windows-v1-release.md)

### DNS e filtro web

- [Instalador e página de bloqueio](history/plans/PLAN-installer-blockpage.md)
- [Resolvedor DNS local](history/plans/dns-resolver.md)
- [SafeSearch e horários](history/plans/dns-safesearch-schedules.md)
- [Antiburla DNS](history/plans/dns-anti-bypass.md)
- [Categorias web](history/plans/web-categories.md)
- [Eventos de bloqueio](history/plans/web-block-log.md)
- [Permitir, bloquear e monitorar](history/plans/web-filter-actions-plan.md)
- [Editor de regras de domínio](history/plans/domain-rules-table-plan.md)
- [Contrato de QA dos navegadores](history/plans/browser-qa-contract-plan.md)

### Controles do Windows

- [Catálogo de aplicativos](history/plans/app-catalog-plan.md)
- [Proteção contra adulteração](history/plans/tamper-protection.md)
- [Ciclo dos testes USB](history/plans/usb-backend-lifecycle-plan.md)
- [Dois cenários de hash WDAC](history/plans/wdac-dual-scenario-hash-plan.md)
- [Escopo do catálogo WDAC](history/plans/windows-wdac-catalog-scan-plan.md)
- [Latência do WDAC](history/plans/windows-wdac-latency-plan.md)
- [Código de recusa 4551 do WDAC](history/plans/windows-wdac-refusal-code-plan.md)

### Diagnóstico dos testes

- [Prazo do inventário no CI](history/plans/inventory-ci-budget-plan.md)
- [Diagnóstico do teste de aplicativos](history/plans/applications-probe-observability-plan.md)
- [Inicialização dos testes do catálogo](history/plans/catalog-fixture-startup-plan.md)
- [Relatórios da VM e eventos WDAC](history/plans/catalog-guest-observation-plan.md)
- [Diagnóstico de aplicação local](history/plans/catalog-local-enforcement-diagnostics-plan.md)
- [Referência de rede do catálogo](history/plans/catalog-network-baseline-order-plan.md)
- [Evidências de limpeza do catálogo](history/plans/catalog-cleanup-evidence-plan.md)

## Decisões de arquitetura

- [0001 — Agente e aceite por sistema operacional (em inglês)](decisions/0001-desktop-platforms.md)
