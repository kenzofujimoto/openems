# Restringir aplicativos no Windows

Use uma VM descartável com suporte ao App Control do Windows (WDAC), um snapshot recuperável e um grupo que só contenha a VM. Separe um executável inofensivo criado para o teste. Não use ferramentas do sistema, de acesso remoto ou de recuperação.

## Escolher a ação

| Objetivo | Onde configurar | O que observar |
| --- | --- | --- |
| Impedir que um arquivo conhecido abra | **Inventário → Bloquear hash** | O arquivo e uma cópia idêntica renomeada têm o mesmo SHA-256. |
| Bloquear a conectividade de um programa | **Inventário → Bloquear rede** | O processo abre, mas não consegue se conectar pelo caminho selecionado. |
| Encerrar um processo pelo nome | **Avançado → Processos a encerrar** | O agente encerra o processo detectado. Pode haver execução antes do encerramento. |

<figure markdown="span">
![Controle de aplicativos com as abas Catálogo, Inventário e Avançado](images/apps.png)
<figcaption>Aplicativos · Dados fictícios. A máquina selecionada fornece a amostra. A regra publicada vale para o grupo inteiro.</figcaption>
</figure>

## Testar o bloqueio por hash

1. Antes de criar a regra, confirme na VM que o programa e uma cópia renomeada abrem. Feche ambos. Registre o resultado e confira o snapshot.
2. Em **Políticas → Aplicativos**, selecione `Piloto`. Abra **Inventário** e confira **Endpoint do inventário**. Aguarde a coleta da VM.
3. Localize a amostra pelo nome e caminho. Expanda **Editor e SHA-256**. Se o hash estiver indisponível, aguarde uma nova coleta válida.
4. Clique em **Bloquear hash**. Em **Avançado → Regras de execução**, confira o valor e o caminho da amostra local.
5. Clique em **Publicar política → Confirmar publicação**. Aguarde o ACK e confira se houve erro ou solicitação de reinício.
6. Tente abrir o original e a cópia. Ambos devem ser recusados antes da execução. Em **Eventos**, filtre a VM e confira os registros de política de aplicativos.

**Para desfazer**, remova a regra de teste em **Avançado**, publique e aguarde o ACK. Confirme que os dois arquivos voltaram a abrir. Resolva qualquer reinício pendente antes de concluir o teste.

## Testar apenas a rede

Após liberar a execução, escolha uma amostra que acesse um serviço de teste controlado. Verifique a conexão inicial. Use **Inventário → Bloquear rede** e confira o caminho em **Avançado → Aplicativos sem acesso à rede**. Publique e aguarde o ACK.

O programa deve abrir e falhar ao acessar o serviço. Para descartar uma queda do serviço, teste a mesma conexão com outro programa autorizado. Remova só o caminho adicionado, publique novamente e confirme a recuperação.

O [roteiro de VM](https://github.com/kenzofujimoto/openems-server/blob/main/docs/vm-acceptance-guide.md) e o [recibo de aplicativos](https://github.com/kenzofujimoto/openems-server/blob/main/validation/windows-v1-rc2-applications-attempt5-2026-12-22.json) detalham os cenários de homologação. O Windows Sandbox não oferece o ambiente de Code Integrity usado nesse ensaio.
