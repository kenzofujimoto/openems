# Gerencie seus dispositivos

Cadastre uma máquina Windows, aplique uma política ao grupo de teste e confira o resultado no dispositivo e no servidor. Para avaliar outras plataformas, use os roteiros de laboratório para [Linux](linux.md) e [macOS](macos.md).

<div class="grid cards" markdown>

-   :material-monitor-dashboard:{ .lg .middle } **Conhecer o console**

    ---

    Explore dados fictícios no navegador ou inicie um servidor de laboratório.

    [Abrir o console →](inicio.md)

-   :material-laptop:{ .lg .middle } **Cadastrar uma máquina**

    ---

    [Prepare o grupo](grupos.md), gere um convite e confira o inventário do agente.

    [Instalar no Windows →](windows.md)

-   :material-web:{ .lg .middle } **Aplicar o primeiro bloqueio**

    ---

    Publique uma regra DNS, teste a resposta e devolva o acesso ao dispositivo.

    [Bloquear um domínio →](dominios.md)

-   :material-text-box-search-outline:{ .lg .middle } **Investigar uma falha**

    ---

    Identifique a versão recebida, localize o evento e recupere o estado anterior.

    [Diagnosticar e reverter →](diagnostico.md)

</div>

## Qual versão estou usando?

| Componente | Escopo deste guia |
| --- | --- |
| Agente Windows **1.0.0 x64** | Versão estável de referência. O piloto cobriu Windows 11 Pro e a VM usou Enterprise Evaluation. O MSI está sem assinatura de distribuição. |
| Console da `main` | Os menus e as capturas refletem as mudanças integradas pelo [PR #37](https://github.com/kenzofujimoto/openems-server/pull/37). A versão do MSI identifica o agente. O servidor e o console podem ter versões diferentes. |
| Código atual | [Pesquise o inventário](inventario.md) no console. Para [personalizar a página de bloqueio](personalizacao.md), use um agente compatível com a personalização por grupo. |
| Exemplos de teste | Os exercícios adaptam cenários de homologação. Uma captura do simulador ilustra o procedimento e usa dados fictícios. Para validar a aplicação, repita o teste no seu ambiente. |

Consulte os [pacotes publicados](https://github.com/kenzofujimoto/openems-server/releases) e a [matriz de aceite](https://github.com/kenzofujimoto/openems-server/blob/main/ACCEPTANCE.md) antes de escolher uma versão.

## Outros procedimentos

- [Testar uma categoria por horário](categorias.md) ou [bloquear o YouTube e testar exceções](youtube.md).
- [Bloquear um aplicativo por hash](aplicativos.md) ou [testar um pendrive em modo de leitura](usb.md).
- [Consultar a API e simular uma automação](api.md) ou [contribuir com o projeto](contribuicao.md).
- [Preparar o ambiente de desenvolvimento](desenvolvimento.md) ou [consultar as notas de versão](releases.md).

Use a busca para localizar termos como `ACK`, `convite` ou `googlevideo.com`. Para guardar um procedimento, abra a página e use **Ctrl+P** para imprimir ou salvar em PDF com as legendas.
