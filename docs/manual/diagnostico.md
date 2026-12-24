# Diagnosticar uma política e reverter alterações

Comece por uma única máquina. Compare o grupo efetivo, a versão publicada e a versão aplicada. **Publicar** grava o perfil no servidor. O **ACK** indica que o agente confirmou a aplicação. Para fechar o teste, verifique também o efeito local.

## Localizar a falha

| Sintoma | O que conferir | Próxima ação |
| --- | --- | --- |
| O console pediu novo login | A sessão expirou ou a conta mudou em outra aba | Entre de novo e confira a publicação em **Auditoria** antes de repetir uma alteração. |
| Máquina ausente | Validade e usos do convite, endereço do servidor e serviço `openems-agent` | Confira a [instalação](windows.md) e a conectividade antes de gerar outro convite. |
| Grupo diferente do esperado | Grupo original, prioridade e condições das regras | Confira a [atribuição automática](grupos.md) e a política por local de rede, se houver. |
| Versão pendente | Último contato, grupo efetivo, avisos e **Eventos → Erro de política** | Restabeleça a conexão ou corrija a incompatibilidade indicada. Aguarde o ACK da versão certa. |
| Outro administrador publicou | A versão do rascunho ficou antiga | Registre sua intenção e use **Recarregar política**. Refaça apenas a mudança necessária sobre a versão atual. |
| O site ainda abre | Ordem das regras, alcance de **Simples** e **Wildcard**, cache e conexão já aberta | Repita a [consulta DNS](dominios.md) e use uma nova sessão do navegador. |
| Categoria sem efeito | Data, quantidade de nomes, associação do domínio e fuso horário | Confira a [publicação das listas](categorias.md) e as exceções explícitas. |
| Não apareceu evento | Ação **Permitir**, filtros ativos, consulta em cache ou lote ainda em trânsito | Refaça a consulta e aguarde o envio. Para registrar sem bloquear, teste **Monitorar** em ambiente autorizado. |
| Aviso de certificado | Modo HTTPS do agente, confiança da raiz local e estado inicial do navegador | Interrompa o teste, confira o cadastro da raiz e recupere a configuração. Preserve a validação TLS. |

## Correlacionar os registros

1. Em **Dispositivos**, abra a máquina e use **Abrir ficha completa** para conferir o estado do agente e o [inventário](inventario.md).
2. Em **Auditoria**, procure a ação `profile.publish`, o grupo e a versão. Ela identifica a publicação administrativa.
3. Em **Eventos**, selecione o dispositivo, o tipo e o detalhe da tentativa. Compare o horário do teste e a quantidade de ocorrências. Uma consulta DNS pode vir de um aplicativo ou de pré-carregamento.
4. As duas telas mostram até mil registros recentes. A exportação respeita os filtros. Antes de compartilhar um relatório, retire nomes de usuários, identificadores, domínios internos e credenciais.

## Reverter sem apagar outras mudanças

- **Rascunho** — use **Descartar alterações**. Nada foi enviado aos agentes.
- **Política publicada** — recupere os valores anteriores, confira se outro administrador publicou depois e desfaça somente a mudança do teste. Publique uma nova versão e aguarde os ACKs.
- **Máquina offline** — registre a pendência. Quando ela retornar, confira o perfil aplicado e repita o teste local antes de encerrar.

## Encerrar o piloto Windows

1. Libere as restrições de teste e confirme a nova versão no agente.
2. Em **Dispositivos**, abra a máquina e escolha **Gerar código de desinstalação** quando a proteção exigir autorização. Guarde o código de uso único em local protegido.
3. Remova pelo Windows Installer com a propriedade `UNINSTALLCODE` quando exigida. Evite registrar o código no histórico ou na evidência.
4. Confira o retorno do MSI, a remoção do serviço, da tarefa de recuperação e da autoridade local. Compare o DNS, o arquivo `hosts`, as raízes de confiança e as políticas do Windows com o estado inicial.

Se algum item divergir, preserve o registro local e investigue antes de reinstalar. O MSI pode manter a configuração e o cadastro em disco. Consulte o [procedimento de recuperação do piloto](https://github.com/kenzofujimoto/openems-server/blob/main/docs/local-windows-pilot.md).
