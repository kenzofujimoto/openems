# Notas de versão

Confira a versão de cada componente antes de seguir um roteiro. O instalador MSI identifica o agente do Windows. O servidor e o console podem vir de outra revisão do repositório.

## OpenEMS 1.0.0

A tag [v1.0.0](https://github.com/kenzofujimoto/openems/tree/v1.0.0) identifica a versão de referência do agente, servidor e painel. Consulte os [downloads](https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0) e confira o SHA-256 do MSI contra o [registro dos pacotes](https://github.com/kenzofujimoto/openems/blob/v1.0.0/validation/windows-v1-rc2-candidate-2026-12-21.json).

- **Windows x64** — o piloto físico usou Windows 11 Pro. A VM usou Windows 11 Enterprise Evaluation. O MSI está sem assinatura de distribuição.
- **Filtro web** — confira as diferenças entre o [bloqueio simples no modo hosts](youtube.md) e as [categorias no modo DNS](categorias.md).
- **Controles do Windows** — os testes de [aplicativos](aplicativos.md) e [armazenamento USB](usb.md) dependem de recursos do ambiente. Verifique os requisitos de cada roteiro.

Para uma instalação nova, siga o [guia do Windows](windows.md). Para atualizar um dispositivo cadastrado, preserve identidade e modos ativos e confira o [procedimento de recuperação](https://github.com/kenzofujimoto/openems/blob/main/docs/local-windows-pilot.md).

## Mudanças integradas à main

O [PR #37](https://github.com/kenzofujimoto/openems/pull/37) integrou a revisão do console, a atribuição por prefixo do nome do dispositivo e o fluxo de automação com aprovação. O servidor e o painel precisam das mudanças correspondentes para usar **começar com** em [regras de grupo](grupos.md). Confira também como [simular uma solicitação](api.md).

Uma alteração integrada à `main` pode aparecer nos guias antes do próximo pacote publicado. Confira a revisão do servidor se a tela diferir das capturas.

## Candidato 1.1.2 e próximos marcos

O MSI do Windows sem assinatura e a imagem do servidor da [revisão 6fbda86](https://github.com/kenzofujimoto/openems/tree/6fbda86baf922dfd55bad712e1290a2b18b9ecd3) estão em avaliação. Os [testes de ciclo de vida do RPM Linux](linux.md) usaram outra compilação. No [macOS](macos.md), ainda faltam o pacote assinado e notarizado e a homologação em um Mac.

O piloto do Windows usou um instalador interno 1.1.1. A candidata 1.1.2 permite atualizar esse piloto sem desinstalar o agente. Procure **OpenEMS Endpoint Agent** e o ícone Relay nos aplicativos instalados. Confira o cadastro, a versão da política e o acesso a sites permitidos e bloqueados após a atualização. O pacote 1.1.3 serve apenas para testes internos. Até concluir o aceite, use a versão publicada para downloads.

| Meta | Escopo planejado |
| --- | --- |
| 1.1 | Windows e validação do candidato |
| 1.2 | [Linux em VM](linux.md), com verificação dos serviços e da recuperação |
| 1.3 | [macOS em laboratório](macos.md), com verificação de assinatura, instalação e remoção |
| 1.4 | [Automação](api.md) |
| 2.0 | Equivalência funcional entre plataformas, sujeita a testes por recurso |

As metas indicam a sequência planejada. Consulte os resultados de cada plataforma antes de aplicar qualquer política.

## Após a versão 1.0.0

O console atual oferece seleção de idioma e [inventário pesquisável](inventario.md). A [personalização da página de bloqueio](personalizacao.md) também exige um agente compatível. O MSI 1.0.0 usa a página integrada.

Consulte o [histórico de mudanças](https://github.com/kenzofujimoto/openems/blob/main/CHANGELOG.md), o [roadmap](https://github.com/kenzofujimoto/openems/blob/main/ROADMAP.md) e a [matriz de aceite](https://github.com/kenzofujimoto/openems/blob/main/ACCEPTANCE.md) para acompanhar as entregas e os testes de cada versão.
