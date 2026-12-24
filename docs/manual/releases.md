# Notas de versão

Confira a versão de cada componente antes de seguir um roteiro. O instalador MSI identifica o agente do Windows. O servidor e o console podem vir de outra revisão do repositório.

## OpenEMS 1.0.0

A tag [v1.0.0](https://github.com/kenzofujimoto/openems-server/tree/v1.0.0) identifica a versão de referência do agente, servidor e painel. Consulte os [downloads](https://github.com/kenzofujimoto/openems-server/releases) e confira o SHA-256 do MSI contra o [registro dos pacotes](https://github.com/kenzofujimoto/openems-server/blob/v1.0.0/validation/windows-v1-rc2-candidate-2026-12-21.json).

- **Windows x64** — o piloto físico usou Windows 11 Pro. A VM usou Windows 11 Enterprise Evaluation. O MSI está sem assinatura de distribuição.
- **Filtro web** — confira as diferenças entre o [bloqueio simples no modo hosts](youtube.md) e as [categorias no modo DNS](categorias.md).
- **Controles do Windows** — os testes de [aplicativos](aplicativos.md) e [armazenamento USB](usb.md) dependem de recursos do ambiente. Verifique os requisitos de cada roteiro.

Para uma instalação nova, siga o [guia do Windows](windows.md). Para atualizar um dispositivo cadastrado, preserve identidade e modos ativos e confira o [procedimento de recuperação](https://github.com/kenzofujimoto/openems-server/blob/main/docs/local-windows-pilot.md).

## Mudanças integradas à main

O [PR #37](https://github.com/kenzofujimoto/openems-server/pull/37) integrou a revisão do console, a atribuição por prefixo do nome do dispositivo e o fluxo de automação com aprovação. O servidor e o painel precisam das mudanças correspondentes para usar **começar com** em [regras de grupo](grupos.md). Confira também como [simular uma solicitação](api.md).

Uma alteração integrada à `main` pode aparecer nos guias antes do próximo pacote publicado. Confira a revisão do servidor se a tela diferir das capturas.

## Em desenvolvimento

A branch `feature/international-console` reúne a prévia de idioma do console, [inventário pesquisável](inventario.md) e [personalização da página de bloqueio](personalizacao.md). Os detalhes podem mudar. Esses recursos estão fora do escopo do MSI 1.0.0.

Consulte o [histórico de mudanças](https://github.com/kenzofujimoto/openems-server/blob/main/CHANGELOG.md), o [roadmap](https://github.com/kenzofujimoto/openems-server/blob/main/ROADMAP.md) e a [matriz de aceite](https://github.com/kenzofujimoto/openems-server/blob/main/ACCEPTANCE.md) para acompanhar as entregas e os testes de cada versão.
