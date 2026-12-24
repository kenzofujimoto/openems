# Bloquear o YouTube e testar exceções

## Bloqueio simples no notebook

Use o domínio quando o objetivo for bloquear o acesso a um site específico. O teste abaixo funciona com o agente configurado em modo `hosts`, sem mudar o DNS do Windows.

1. Confirme em **Dispositivos** que o grupo de teste contém apenas a máquina escolhida. Anote as regras ativas e a versão. Em janelas novas do Chrome e do Firefox, abra [YouTube](https://www.youtube.com/) e [example.org](https://example.org/). Verifique que ambos carregam.
2. Abra **Políticas → Filtro web → Domínios** e confira o grupo. Clique em **Bloquear site**, digite `youtube.com` e escolha **Adicionar ao rascunho**. A [tela de revisão](dominios.md) mostra as inclusões e remoções.
3. Clique em **Publicar política** e confirme apenas se a mudança atingir as máquinas esperadas. Aguarde **Aplicada** para a nova versão.
4. Feche as janelas de teste e repita a navegação em perfis novos. Com a página HTTPS configurada e a raiz confiável, o título deve ser **Acesso bloqueado** e a página deve identificar `www.youtube.com`. Confira também que `example.org` continua acessível.
5. Remova somente a regra criada neste exercício, publique, espere a confirmação e abra os dois sites novamente. Compare as regras com as que anotou no início. A restauração gera outra versão.

!!! example "Resultado do ensaio de 23/12/2026"
    No notebook com o agente 1.0.0, Chrome e Firefox abriram o YouTube antes do teste. Com a regra ativa, ambos mostraram **Acesso bloqueado** e o controle continuou acessível. A página de bloqueio também respondeu HTTP 200. Por isso, confira o conteúdo em vez de usar apenas o código HTTP.

    Após remover a regra, o agente confirmou a versão 8 com os mesmos dois bloqueios da versão 6. Os dois navegadores voltaram a abrir a página do YouTube.

    Este ensaio verificou a página inicial. Um bloqueio simples cobre o domínio e a variante com `www`. Aplicativos, vídeos já carregados e outros subdomínios podem usar caminhos diferentes.

## Exceção com streaming bloqueado

Este segundo exercício requer **modo DNS**. O [ensaio por categoria no Windows Sandbox](categorias.md) verificou as respostas DNS e as páginas HTTPS. O teste de reprodução descrito a seguir é um ensaio separado.

Uma página de vídeo pode exibir título e miniatura mesmo com a reprodução bloqueada. O objetivo aqui é identificar qual consulta DNS impede a reprodução e testar uma exceção no grupo `Piloto`.

No [ensaio registrado em Chrome e Firefox](https://github.com/kenzofujimoto/openems-server/blob/main/validation/second-machine-browsers-2026-10-28.json), a página abriu e o vídeo só avançou depois da liberação da rede de distribuição de mídia. O procedimento abaixo adapta o [roteiro original](https://github.com/kenzofujimoto/openems-server/blob/main/docs/second-machine-acceptance.md) à tabela de domínios do console.

### 1. Confirmar a classificação

Verifique se a lista de homologação inclui `youtube.com`, `ytimg.com` e `googlevideo.com` na categoria `streaming`. As listas variam entre ambientes. Se a sua não tiver essa classificação, o resultado pode ser diferente.

Com o agente em modo DNS e sem outra regra interferindo, escolha um vídeo público que reproduza sem login. Teste antes de alterar a política. Em **Filtro web → Categorias**, bloqueie a categoria de streaming, [publique e aguarde o ACK](dominios.md).

### 2. Separar a página da reprodução

1. Em **Domínios → Regra avançada**, crie uma regra **Wildcard → Permitir** para `youtube.com`. Repita para `ytimg.com`. Salve cada domínio sem asterisco. Coloque as exceções acima de regras que também correspondam a esses nomes.
2. Publique e espere a confirmação da máquina. Feche conexões antigas e abra o vídeo em um perfil de teste do Chrome ou Firefox.
3. Se a página abrir e o vídeo não avançar, filtre **Eventos → Site bloqueado** pela máquina. Procure subdomínios de `googlevideo.com` no horário do teste.
4. Se o bloqueio estiver confirmado e essa permissão tiver sido autorizada, adicione **Wildcard → Permitir** para `googlevideo.com`. Publique, aguarde o ACK e repita o teste nos dois navegadores.

**Critério de sucesso** — observe se o contador de reprodução avança por pelo menos 10 segundos em cada navegador. Um evento DNS isolado não comprova reprodução. Registre a versão aplicada e o resultado de cada teste, sem URLs pessoais.

!!! warning "Alcance da exceção"
    Uma regra Wildcard libera o domínio base e todos os subdomínios para o grupo. Isso pode liberar outros conteúdos na mesma infraestrutura. Evite ampliar a exceção quando o evento observado tiver outra causa.

## Importar a configuração final em um grupo limpo

Esta opção substitui a criação manual das três regras. Salve o exemplo em UTF-8 como `youtube.csv`. Não importe sobre regras idênticas.

```csv
domain,type,action
youtube.com,wildcard,allow
ytimg.com,wildcard,allow
googlevideo.com,wildcard,allow
```

Em **Domínios → Importar CSV**, confira a prévia, clique em **Importar 3 domínios** e revise a ordem. A importação acrescenta linhas ao fim do rascunho. Publique somente após conferir o grupo e a precedência.

## Restaurar o perfil

Remova apenas as exceções introduzidas no teste, restaure a ação original da categoria, publique e aguarde o ACK. Repita o acesso inicial. Se a reprodução continuar diferente, [confira a versão, as outras regras e o cache](diagnostico.md).
