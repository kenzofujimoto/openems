# Automação de chamados com aprovação

[English](automation.md)

A CLI `python -m tools.openems_automation` recebe um objeto JSON pela entrada padrão e devolve um objeto JSON pela saída padrão. A única ação disponível é acrescentar um bloqueio **Simples** a um grupo com perfil já publicado. O modo padrão consulta o OpenEMS sem alterar políticas. A CLI não abre serviço, chama modelo, interpreta texto livre ou envia resposta ao solicitante.

## Entrada e alcance

```json
{"ticket_id":"INC-42","action":"block_domain","group":"Default","domain":"example.org"}
```

- `ticket_id` começa com letra ou dígito ASCII e aceita até 64 caracteres, incluindo hífen e sublinhado. O identificador serve para correlação no ITSM.
- `group` é o nome exato do grupo efetivo. Começa com letra ou dígito ASCII e aceita até 128 caracteres, incluindo espaço, ponto, hífen e sublinhado.
- `domain` é um nome DNS. O agente normaliza IDNA e caixa. `example.org` abrange também `www.example.org`. Se a entrada já começa por `www.`, vale apenas para esse nome. Outros subdomínios ficam fora do bloqueio.
- URLs, IPs, curingas, campos adicionais, chaves repetidas e objetos acima de 8.192 caracteres são recusados. O domínio do servidor de gestão também é protegido. O operador deve conferir dependências de identidade, atualização, conectividade e serviços compartilhados.

Mantenha descrição, anexos e comentários do chamado fora da CLI. Trate qualquer texto e toda saída do modelo como dados não confiáveis. Valide a identidade do solicitante, a autorização para o grupo e o número do chamado no sistema de origem. A CLI não consulta o ITSM.

## Execução

Use a raiz do checkout com o ambiente de desenvolvimento de `requirements-dev.txt` ativado. A CLI usa HTTPX e Pydantic, além da validação compartilhada de política do próprio projeto. Configure `OPENEMS_BASE_URL` como origem HTTPS sem caminho, segredo ou parâmetros. HTTP só é aceito em `localhost`, `127.0.0.1` e `[::1]`. A CLI valida certificados, ignora proxies do ambiente, rejeita redirecionamentos e usa timeout de 10 segundos por operação HTTP.

Obtenha sessões Bearer temporárias pelo fluxo de autenticação do OpenEMS (`POST /api/v1/auth/login`). Injete os tokens no processo correspondente por meio de um cofre ou executor isolado. Evite argumentos de linha de comando, histórico, logs, repositório e contexto do modelo. Os exemplos presumem credenciais já injetadas.

### 1. Simular com uma conta viewer

Injete somente `OPENEMS_READ_TOKEN`. No PowerShell, execute em um diretório de trabalho confiável, com acesso restrito à proposta gravada.

```powershell
$env:OPENEMS_BASE_URL = 'https://ems.example'
$ticket = '{"ticket_id":"INC-42","action":"block_domain","group":"Default","domain":"example.org"}'
$result = $ticket | python -m tools.openems_automation
if ($LASTEXITCODE -ne 0) { throw $result }
$result
if (($result | ConvertFrom-Json).state -eq 'proposed') {
    $result | Set-Content -LiteralPath .\INC-42.json -Encoding ascii
}
```

Com `unchanged`, a regra explícita já cobre o pedido e nenhuma publicação é necessária. Com `proposed`, confira o chamado, domínio normalizado, origem, grupo, número de membros, campo alterado, versão original e validade. Consulte a lista efetiva de dispositivos no painel. A saída não contém a política completa, nomes de máquinas ou tokens. Preserve o JSON original e encaminhe o `fingerprint` para revisão em canal autenticado.

### 2. Publicar no executor do operador

Use outro processo, sem acesso pelo modelo, com a mesma origem e `OPENEMS_WRITE_TOKEN` da sessão de um administrador. A aprovação independente deve fornecer `OPENEMS_APPROVED_FINGERPRINT` no ambiente. O exemplo pede que o operador cole o valor conferido no registro aprovado. Nunca copie esse valor automaticamente da saída da simulação.

```powershell
$env:OPENEMS_BASE_URL = 'https://ems.example'
$env:OPENEMS_APPROVED_FINGERPRINT = Read-Host 'Fingerprint aprovado no ITSM'
try {
    Get-Content -Raw -LiteralPath .\INC-42.json | python -m tools.openems_automation --apply
    if ($LASTEXITCODE -ne 0) { throw 'Verifique o estado antes de repetir a operação.' }
} finally {
    Remove-Item Env:OPENEMS_APPROVED_FINGERPRINT -ErrorAction SilentlyContinue
}
```

O fingerprint SHA-256 vincula o pedido, servidor, grupo, conjunto de membros registrados, campo, versão e digests da política aos horários de emissão e expiração em segundos Unix. Vale por dez minutos. É um identificador público de integridade. A autorização depende do isolamento do executor e do registro de aprovação. Quem controla o ambiente e o token administrativo pode publicar diretamente pela API.

Antes de publicar, a CLI lê novamente os perfis, vínculos por localização e membros efetivos, verifica as capacidades informadas e reconstrói a política a partir da versão atual. Usa `If-Match` no único POST para `/api/v1/profiles/{group}`. Se o servidor responder 412, simule e revise de novo. Mudanças de membros e de capacidades entre a última consulta e o POST ainda são possíveis porque a API só verifica o digest da política de forma atômica. Confira os avisos (`warnings`) e o estado após o envio.

### 3. Conferir a aplicação com a conta viewer

No processo de leitura, reutilize a proposta original, inclusive depois de expirar.

```powershell
Get-Content -Raw -LiteralPath .\INC-42.json | python -m tools.openems_automation --status
```

| Estado | Interpretação |
|---|---|
| `published` | O servidor confirmou a nova versão. A aplicação está por verificar. |
| `already_published` | A repetição encontrou a versão e o digest esperados. Nenhum novo POST foi feito. |
| `not_published` | O perfil ainda está na versão original. |
| `pending` | Um ou mais membros ainda não confirmaram grupo, versão e digest. |
| `agent_error` | Há erro registrado em algum membro. Confira os detalhes no painel. |
| `acknowledged` | Todos os membros registrados do conjunto conferido reportaram a versão esperada sem erro atual. |
| `superseded` | A versão ou o digest mudou. Revise o perfil atual antes de tomar outra ação. |

A saída de erro contém `error` e o processo retorna 1. Os resultados de consulta retornam 0, inclusive `pending` e `agent_error`. Inspecione o campo `state` antes de fechar o chamado. Se a conexão cair durante a publicação, consulte `--status` antes de tentar novamente. A CLI não repete o POST automaticamente. Uma repetição aprovada compara versão e conteúdo, inclusive após reversão. Não há banco de chamados ou prova de qual processo produziu uma versão idêntica. Mantenha o histórico de aprovação e deduplicação no ITSM, correlacionando versão, horário e administrador com `profile.publish` na auditoria.

## Compatibilidade e limites

- Para perfis sem regras ordenadas ativas, a CLI acrescenta o domínio a `web_filter.blocked`. Uma tabela `domain_rules` vazia é removida porque a API recusa sua combinação com listas legadas preenchidas. Assim o modo hosts continua disponível.
- Quando há regras ordenadas, a CLI acrescenta `simple/block` no fim e exige as capacidades aplicáveis, incluindo DNS. A primeira correspondência vale. Exceções explícitas de permissão ou monitoramento sobre qualquer nome do pedido impedem a mudança.
- Grupos vazios, sem perfil, vinculados a políticas de localização ou com capacidades ausentes exigem análise manual. A CLI também recusa `app_catalog`, pois o servidor pode regenerar regras de aplicativos no POST. As demais seções permanecem intactas.
- Os membros registrados incluem máquinas offline. Um ACK confirma o estado reportado pelo agente. Valide o efeito esperado no endpoint quando necessário, considerando cache DNS, conexões já abertas e regras independentes.
- A API atual permite leitura ampla ao viewer e escrita administrativa ao admin. Não há permissão delegada restrita a um grupo e uma ação. O ambiente do modelo deve ficar sem tokens, shell e acesso direto à API.

## Próximas integrações

Uma integração futura pode usar n8n para autenticar eventos do ITSM, correlacionar chamados e encaminhar a revisão. Ollama pode extrair os quatro campos do pedido em um processo sem credenciais. Um adaptador MCP pode expor somente a simulação e a consulta com argumentos fixos, sem comandos arbitrários. A publicação continua em executor separado, liberado pelo fluxo autenticado de aprovação. Antes de habilitar publicação autônoma, faltam permissões por ação e grupo, idempotência persistente por chamado, auditoria do aprovador e verificação transacional do conjunto de membros no servidor.

Para testar sem API externa, execute `python -m pytest tests/test_automation.py -q`. A suíte usa o aplicativo FastAPI com dados em memória e transporte simulado.
