# Guia de administração

O OpenEMS distribui políticas a dispositivos por grupo. Use este guia para cadastrar um Windows, testar um bloqueio e confirmar o resultado no agente e no servidor.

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
| Console em prévia | Os menus e as capturas seguem a branch `feature/ems-console`. Alguns comandos podem estar em outro lugar ou ausentes no painel da versão estável. |
| Exemplos de teste | Os exercícios adaptam cenários de homologação. Uma captura do simulador ilustra o procedimento e usa dados fictícios. Para validar a aplicação, repita o teste no seu ambiente. |

Consulte os [pacotes publicados](https://github.com/kenzofujimoto/openems-server/releases) e a [matriz de aceite](https://github.com/kenzofujimoto/openems-server/blob/main/ACCEPTANCE.md) antes de escolher uma versão.

## Outros procedimentos

- [Testar uma categoria por horário](categorias.md) ou [liberar o YouTube com streaming bloqueado](youtube.md).
- [Bloquear um aplicativo por hash](aplicativos.md) ou [testar um pendrive em modo de leitura](usb.md).
- [Consultar a API e simular uma automação](api.md).

Use a busca para localizar termos como `ACK`, `convite` ou `googlevideo.com`. Para guardar um procedimento, abra a página e use **Ctrl+P** para imprimir ou salvar em PDF com as legendas.
