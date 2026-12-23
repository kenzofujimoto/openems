# Consultar a API e simular um chamado

Use a API de administração para conferir o estado do servidor. A CLI da prévia também permite simular um chamado de bloqueio de domínio para um único grupo publicado.

## Consultar a quantidade de dispositivos

Use uma sessão temporária de leitura obtida pelo fluxo de autenticação do servidor (`POST /api/v1/auth/login`). O exemplo pressupõe que um cofre injete `OPENEMS_BASE_URL` com a origem HTTPS, sem `/panel/`, e `OPENEMS_READ_TOKEN` com o token Bearer de uma conta `viewer`. Não cole credenciais em scripts ou chamados.

```powershell
$origin = $env:OPENEMS_BASE_URL
$headers = @{ Authorization = "Bearer $env:OPENEMS_READ_TOKEN" }
Invoke-RestMethod -Method Get -Uri "$origin/api/v1/endpoints/count" -Headers $headers -MaximumRedirection 0 -ErrorAction Stop
```

Com uma máquina cadastrada, o corpo JSON esperado é `{"count":1}`. O número representa o total de cadastros. Para saber se a política foi aplicada, compare as consultas abaixo.

| Consulta | O que conferir |
| --- | --- |
| `GET /api/v1/profiles` | Grupo (`vdom`), versão e resumo criptográfico (`digest`) da política publicada |
| `GET /api/v1/endpoints/index` | Grupo efetivo (`effective_vdom`), grupo aplicado (`applied_vdom`), versão (`config_version`), `applied_digest` e `last_error` |
| `GET /api/v1/endpoints/detail?devid=LAB-01` | Estado de uma única máquina. Substitua o ID fictício pelo identificador codificado para URL. |

**HTTP 401** indica que a autenticação é necessária ou a sessão deixou de ser válida. Renove-a pelo fluxo de login. Para **HTTP 403**, confira as permissões da conta. Em uma publicação com **HTTP 412**, releia o perfil e revise a mudança sobre a versão vigente.

## Simular um bloqueio simples

Na raiz do projeto, use o ambiente Python de desenvolvimento com `requirements-dev.txt` instalado. Antes de usar o chamado, confira a autorização do solicitante e o grupo efetivo. O exemplo usa o grupo fictício `Piloto`, com pelo menos uma máquina cadastrada.

```powershell
$ticket = '{"ticket_id":"INC-42","action":"block_domain","group":"Piloto","domain":"example.org"}'
$result = $ticket | python -m tools.openems_automation
if ($LASTEXITCODE -ne 0) { throw $result }
$result | ConvertFrom-Json
```

A simulação consulta o servidor sem publicar. Com `unchanged`, o pedido já está coberto. Com `proposed`, confira domínio, grupo, quantidade de máquinas, versão inicial e validade da proposta. Confirme a lista de dispositivos pelo console. Guarde o JSON original sem alterações.

## Separar a aprovação da execução

1. O operador revisa a proposta e o `fingerprint` em um canal autenticado. A aprovação deve ser independente da simulação.
2. Um executor separado recebe `OPENEMS_WRITE_TOKEN` e `OPENEMS_APPROVED_FINGERPRINT` do fluxo autorizado. Só nesse processo, `--apply` recebe a proposta original pela entrada padrão.
3. Com a credencial de leitura, envie a mesma proposta a `--status`. Se houver erro de transporte, consulte o estado antes de repetir uma publicação.
4. Com `pending`, aguarde as confirmações. Com `agent_error`, [investigue o erro](diagnostico.md). Com `acknowledged`, valide o [efeito no Windows](dominios.md). Se a versão tiver sido substituída (`superseded`), revise o perfil atual.

A CLI aceita somente bloqueios simples. Grupos vazios, perfis incompatíveis ou políticas por local exigem revisão manual. Para o procedimento completo, consulte [Automação de chamados com aprovação](https://github.com/kenzofujimoto/openems-server/blob/4121b0392c2abee99bf7d18e1a5d804a588eb9f9/docs/automation.md).
