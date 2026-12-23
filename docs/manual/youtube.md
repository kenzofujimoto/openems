# Liberar o YouTube com streaming bloqueado

Uma página de vídeo pode exibir título e miniatura mesmo com a reprodução bloqueada. O objetivo aqui é identificar qual consulta DNS impede a reprodução e testar uma exceção no grupo `Piloto`.

No [ensaio registrado em Chrome e Firefox](https://github.com/kenzofujimoto/openems-server/blob/main/validation/second-machine-browsers-2026-10-28.json), a página abriu e o vídeo só avançou depois da liberação da rede de distribuição de mídia. O procedimento abaixo adapta o [roteiro original](https://github.com/kenzofujimoto/openems-server/blob/main/docs/second-machine-acceptance.md) à tabela de domínios da prévia.

## 1. Confirmar a classificação

Verifique se a lista de homologação inclui `youtube.com`, `ytimg.com` e `googlevideo.com` na categoria `streaming`. As listas variam entre ambientes. Se a sua não tiver essa classificação, o resultado pode ser diferente.

Com o agente em modo DNS e sem outra regra interferindo, escolha um vídeo público que reproduza sem login. Teste antes de alterar a política. Em **Filtro web → Categorias**, bloqueie a categoria de streaming, [publique e aguarde o ACK](dominios.md).

## 2. Separar a página da reprodução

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
