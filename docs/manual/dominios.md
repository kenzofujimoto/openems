# Bloquear um domínio e conferir o resultado

Neste exercício, você vai bloquear um domínio no grupo `Piloto`, confirmar a tentativa em **Eventos** e restaurar o acesso. Use um [agente em modo DNS](windows.md) e um domínio de laboratório que resolva normalmente. Substitua `example.net` pelo domínio sob seu controle.

## 1. Medir o acesso inicial

Na máquina de teste, registre a resposta DNS e abra o site em uma janela nova. Se ele já falhar antes da política, escolha outro domínio ou resolva a falha inicial.

```powershell
$testDomain = 'example.net'
Clear-DnsClientCache
Resolve-DnsName -Name $testDomain -Type A -DnsOnly -NoHostsFile -QuickTimeout
```

## 2. Criar o rascunho

1. Em **Políticas → Filtro web**, escolha `Piloto` e abra **Domínios**. Confira se a máquina faz parte desse grupo. Registre a versão atual.
2. Clique em **Bloquear site**, digite `example.net` e selecione **Adicionar ao rascunho**. Informe apenas o domínio, sem `https://`, porta ou caminho.

<figure markdown="span">
![Filtro web com o seletor de grupo e a tabela de regras de domínio](images/web.png)
<figcaption>Filtro web · Dados fictícios. Verifique o grupo e a ordem das regras antes de editar.</figcaption>
</figure>

<figure markdown="span">
![Janela Bloquear site com o campo Domínio e a opção Adicionar ao rascunho](images/block.png)
<figcaption>Bloquear site · Exemplo simulado. A regra rápida usa o tipo Simples. O rascunho ainda não chegou aos agentes.</figcaption>
</figure>

**Simples** inclui `example.net` e `www.example.net`. Para abranger também `a.example.net` e `a.b.example.net`, escolha **Regra avançada → Wildcard** e digite o domínio base sem `*.`.

## 3. Publicar para o grupo

Clique em **Publicar política**. Compare os dispositivos previstos, a quantidade offline e o resumo das mudanças. Se houver outra alteração, cancele e confira o rascunho. Se o escopo estiver correto, clique em **Confirmar publicação**.

<figure markdown="span">
![Revisão de política com o grupo, as alterações e a confirmação de publicação](images/review.png)
<figcaption>Revisão · Dados fictícios. A confirmação envia a política ao servidor. O ACK de cada agente chega após a aplicação.</figcaption>
</figure>

Anote a nova versão e espere a confirmação da máquina de teste. Se ela ficar pendente, [verifique a sincronização](diagnostico.md).

## 4. Testar e desfazer

1. Repita a consulta DNS do passo 1. Espere uma resposta de bloqueio. Abra uma nova conexão no navegador. Com a página HTTPS configurada e confiável, confira a página local.
2. Em **Eventos**, selecione o dispositivo, escolha **Site bloqueado** e procure pelo domínio. Confira o horário e aguarde o envio do lote pelo agente.
3. Para desfazer, clique em **Remover → Remover do rascunho** na linha adicionada. Publique novamente, confirme o ACK e repita a consulta. O acesso deve voltar ao estado inicial. Se ainda estiver editando sem publicar, **Descartar alterações** basta.

## Criar uma exceção acima do bloqueio

A primeira linha correspondente vence. Experimente esta ordem em um perfil de teste, usando **Regra avançada** e **Salvar domínio** para cada entrada.

| Ordem | Domínio | Tipo | Ação |
| --- | --- | --- | --- |
| 1 | `a.example.net` | Simples | Monitorar |
| 2 | `example.net` | Wildcard | Bloquear |

A consulta a `a.example.net` passa e gera um evento. A consulta a `b.example.net` é bloqueada. Inverta a ordem pelas setas e publique para observar que o bloqueio mais amplo passa a alcançar ambos. Ao terminar, remova as duas regras e publique a restauração.

O cenário adapta os [testes de escopo e precedência](https://github.com/kenzofujimoto/openems-server/blob/main/tests/test_ordered_domains.py). Para regras com horários, veja [categorias e horários](categorias.md).
