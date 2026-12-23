# Testar categorias e horários

O agente pode permitir, monitorar ou bloquear consultas conforme a categoria do domínio. Use uma máquina em modo DNS, um grupo de teste e um domínio conhecido que pertença a uma só categoria publicada.

## Conferir as listas

Em **Políticas → Filtro web → Categorias**, confira a data de publicação e o número de domínios. Se a lista estiver vazia ou desatualizada, corrija a publicação antes do teste.

No laboratório com Docker Compose, a atualização por UT1 é opcional. O operador deve verificar a origem e as condições de uso, configurar `OPENEMS_UT1_URL` com o endereço HTTPS do arquivo de listas e iniciar o serviço na raiz do projeto.

```bash
docker compose --profile categories up -d categories
docker compose --profile categories ps
```

Espere a primeira publicação. Confirme no painel que a categoria desejada aparece e que o agente recebeu a base. Se uma lista necessária estiver ausente ou inválida, investigue o ACK antes de continuar.

## Exemplo verificado no Windows Sandbox

Em 23/12/2026, o teste usou o MSI de produção 1.0.0 em um Windows descartável. Um servidor de teste forneceu três listas da mesma atualização UT1 do laboratório. O agente usou seu DNS local e a página de bloqueio HTTPS. A máquina física permaneceu no modo `hosts`.

1. Em **Filtro web → Categorias**, escolha **Bloquear** para **Jogos**, **Compras** e **Áudio e vídeo**.
2. Em **Domínios**, crie uma regra simples para **Permitir** `store.steampowered.com`. Confira as demais regras e a prioridade. Publique e aguarde confirmação.
3. Teste os seguintes endereços. No laboratório, a consulta A bloqueada retornou `127.0.0.1`. Outros ambientes podem usar uma resposta diferente conforme o modo de bloqueio.

| Endereço | O que o teste confirmou |
| --- | --- |
| `steamcommunity.com` | Bloqueio por Jogos e página HTTPS confiável |
| `api.steampowered.com` | Bloqueio e evento de Jogos |
| `www.ebay.com` | Bloqueio, página HTTPS confiável e evento de Compras |
| `www.youtube.com` | Bloqueio, página HTTPS confiável e evento de Áudio e vídeo |
| `www.googlevideo.com` | Bloqueio da consulta DNS |
| `store.steampowered.com` | Resolução normal pela exceção |
| `example.org` | Resolução normal como controle |

```powershell
Resolve-DnsName www.youtube.com -Type A -DnsOnly -NoHostsFile
Resolve-DnsName store.steampowered.com -Type A -DnsOnly -NoHostsFile
```

Use o resolvedor do sistema. Em **Eventos**, confira a categoria e a máquina. A ausência de um evento isolado pode refletir o intervalo de envio. Para desfazer, restaure as decisões originais e retire somente a exceção de teste. Publique novamente e verifique os resultados.

O ensaio automatizado concluiu 11 verificações, inclusive a integridade do cache de Jogos e a restauração de DNS, confiança e arquivo `hosts` na desinstalação. O Windows Installer retornou `0`. Não é necessário desinstalar o agente para retirar uma regra.

As listas são da [Université Toulouse Capitole](https://dsi.ut-capitole.fr/blacklists/), sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). A classificação pode mudar entre atualizações.

## Comparar as três ações

1. Selecione `Piloto`. Anote a configuração atual. Use um perfil sem exceções para o domínio e mantenha **Monitorar todos os domínios observados pelo DNS** desligado.
2. Selecione a ação na linha da categoria. Clique em **Publicar política → Confirmar publicação** e aguarde o ACK.
3. Repita a [consulta DNS](dominios.md) com o domínio de teste e filtre **Eventos** pelo dispositivo. Repita a sequência para cada linha da tabela, anotando o horário de cada tentativa.

| Ação | Resposta DNS esperada | Evento esperado para a consulta |
| --- | --- | --- |
| Permitir | Acesso normal | Nenhum evento de navegação |
| Monitorar | Acesso normal | Domínio monitorado |
| Bloquear | Acesso negado | Site bloqueado |

Se houver várias categorias correspondentes, **Bloquear** prevalece sobre **Monitorar**, que prevalece sobre **Permitir**. Uma regra correspondente da tabela **Domínios** tem prioridade sobre categorias e horários.

## Restringir apenas durante uma janela

1. Restaure a ação permanente de teste para **Permitir**. Em **Horários**, informe o fuso `America/Sao_Paulo` e clique em **Adicionar horário**.
2. Deixe marcada apenas a segunda-feira, defina o início às **08:00**, o fim às **18:00** e selecione **Bloquear** para a categoria na janela.
3. Publique e aguarde o ACK. Com os mesmos domínio e dispositivo, compare uma consulta dentro da janela com outra fora dela. Para um ensaio curto, ajuste os horários para o dia e a hora locais antes de publicar.

O início está incluído e o fim está excluído. Na configuração de exemplo, segunda às 17:59 está dentro e às 18:00 está fora. As restrições de janelas ativas se somam às permanentes. Uma janela encerrada não libera um bloqueio permanente.

**Para desfazer**, use **Remover horário**, restaure as ações da categoria e do monitoramento, publique e repita a consulta após o ACK.

O exercício combina a [matriz de homologação](https://github.com/kenzofujimoto/openems-server/blob/main/docs/web-filter-actions-acceptance.md), os [testes das ações web](https://github.com/kenzofujimoto/openems-server/blob/main/tests/test_web_actions.py) e os [testes dos limites de horário](https://github.com/kenzofujimoto/openems-server/blob/main/tests/test_policy_schedules.py).
