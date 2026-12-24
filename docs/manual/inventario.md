# Consultar o inventário de uma máquina

Use o inventário para identificar o executável ou o dispositivo USB antes de alterar uma política. A ficha mostra a última coleta do agente. Os dados podem ter mudado desde a coleta.

## Conferir o que o agente informou

1. Em **Dispositivos**, procure a máquina pelo nome ou ID. Confira o grupo efetivo e o último contato.
2. Abra o painel lateral da máquina ou selecione **Abrir ficha completa**. Localize **Inventário do agente** e confira **Última coleta**.
3. No console integrado à `main` pelo [PR #37](https://github.com/kenzofujimoto/openems-server/pull/37), expanda **Aplicativos** ou **Dispositivos USB**. Confira a versão e o caminho do programa ou a combinação de fabricante, produto e número de série da unidade.

## Buscar e inspecionar um item

!!! info "Prévia em desenvolvimento"
    As abas, a busca, os filtros e a paginação abaixo pertencem à branch `feature/international-console`. Instalar o MSI 1.0.0 não atualiza o console.

| Aba | Campos pesquisáveis | Filtro de estado |
| --- | --- | --- |
| **Aplicativos** | Nome, editor, versão, caminho ou SHA-256 | **Em execução** na última coleta |
| **USB** | Produto, fabricante, VID, PID, número de série, unidade, classe ou ID de instância | **Conectados** na última coleta |

1. Selecione a aba desejada. O número na aba indica o total informado. Com o foco na aba, use as setas para a esquerda ou direita para alternar.
2. Em **Buscar aplicativos**, digite parte do nome do executável, como `amostra.exe`. Marque **Em execução** para conferir se a coleta o encontrou ativo. Para armazenamento, use **Buscar USB** e, se necessário, **Conectados**.
3. Confira o intervalo de resultados. Cada página mostra até dez itens. Use **Anterior** e **Próxima** para percorrer a lista. Trocar de aba limpa a busca e o filtro.
4. Selecione a linha ou **Detalhes**. Compare o hash e o caminho do arquivo ou o identificador de instância da unidade. Use **Fechar** ou **Esc** para voltar.

## Quando um item não aparece

Limpe o filtro de estado e a busca. Verifique o horário da coleta e confirme se o dispositivo voltou a se comunicar. Uma lista vazia pode indicar que o agente ainda não informou os itens. Preserve a privacidade de caminhos, nomes e identificadores ao compartilhar evidências.

A consulta é somente leitura. Para restringir um item, confira primeiro o [grupo de destino](grupos.md) e use **Políticas → [Aplicativos](aplicativos.md)** ou **Políticas → [USB](usb.md)**. A restrição vale para o grupo inteiro.
