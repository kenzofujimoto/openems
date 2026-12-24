# Controlar o armazenamento USB

O exercício usa uma VM com repasse físico de USB e um pendrive de teste sem dados importantes. O Windows Sandbox não repassa esse dispositivo. Mantenha a administração e a recuperação da VM independentes do pendrive.

## Conferir o dispositivo

1. Conecte o pendrive à VM e confirme que o Windows consegue ler e criar um arquivo descartável. Mantenha um arquivo de referência no dispositivo.
2. Abra **Políticas → USB** e selecione `Piloto`. Em **Inventário USB**, escolha o **Endpoint do inventário** da VM e confira a última coleta.
3. Identifique o pendrive pelo fabricante, produto e número de série, quando disponível. Anote a ação padrão e a ordem das regras anteriores.

<figure markdown="span">
![Controle de USB com a ação padrão de armazenamento e as regras por dispositivo](images/usb.png)
<figcaption>USB · Dados fictícios. Uma ação pelo inventário cria ou atualiza uma regra no topo da lista para todo o grupo.</figcaption>
</figure>

## Testar sem restringir os outros dispositivos

Em um grupo novo, mantenha **Ação padrão para armazenamento** em **Permitir**. Na linha do pendrive, escolha a ação de cada etapa. Confira os seletores, clique em **Publicar política → Confirmar publicação** e espere o ACK antes de cada teste.

| Etapa | Ação do pendrive | Verificação na VM |
| --- | --- | --- |
| 1 | Somente leitura | Abra o arquivo de referência. A tentativa de criar outro arquivo deve falhar. |
| 2 | Bloquear | Confira se o acesso ao armazenamento é negado. |
| 3 | Permitir | Repita a leitura e a gravação. Ambas devem funcionar. |

Em **Eventos**, confira a VM, o horário e os tipos **USB em somente leitura** e **USB bloqueado** nas etapas correspondentes. Se o inventário estiver antigo ou o dispositivo não tiver suporte, interrompa o teste. Evite ampliar a restrição para todo o grupo.

## Entender e desfazer uma exceção

O agente usa a primeira regra que atender a todos os seletores preenchidos. **VID** identifica o fabricante e **PID** identifica o produto. Uma regra só com esse par pode alcançar vários pendrives iguais. Para distinguir uma unidade, confira o número de série ou o identificador de instância em **Seletores avançados**.

A ação padrão vale para armazenamento sem regra correspondente. Se o grupo já bloqueia armazenamento, uma exceção específica em **Permitir** deve ficar acima de regras mais amplas. Use **Subir** ou **Descer** para ajustar a ordem.

Para restaurar a configuração anterior, remova a regra de teste ou recupere os valores e a posição originais. Confira a ação padrão, publique e valide a leitura e a escrita após o ACK. O [recibo de USB físico](https://github.com/kenzofujimoto/openems-server/blob/main/validation/windows-v1-rc2-usb-attempt4-2026-12-22.json) inclui verificações de liberação e remoção.
