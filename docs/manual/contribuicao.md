# Contribuir com o OpenEMS

Comece pelo [guia de contribuição](https://github.com/kenzofujimoto/openems-server/blob/main/CONTRIBUTING.md) e pelo [código de conduta](https://github.com/kenzofujimoto/openems-server/blob/main/CODE_OF_CONDUCT.md). Consulte o [roadmap](https://github.com/kenzofujimoto/openems-server/blob/main/ROADMAP.md) e procure relatos existentes antes de abrir um novo.

## Escolher o canal

| Situação | Como encaminhar |
| --- | --- |
| Erro reproduzível | Use o [formulário de erro](https://github.com/kenzofujimoto/openems-server/issues/new?template=bug.yml) e informe versão, ambiente, passos mínimos e o resultado observado. |
| Sugestão | Abra uma [proposta de recurso](https://github.com/kenzofujimoto/openems-server/issues/new?template=feature.yml). Explique quem precisa da mudança, a tarefa e como verificar o resultado. |
| Instrução desatualizada | Use o [formulário de documentação](https://github.com/kenzofujimoto/openems-server/issues/new?template=documentation.yml). Inclua página, idioma, etapa e correção proposta. |
| Suspeita de vulnerabilidade | Siga a [política de segurança](https://github.com/kenzofujimoto/openems-server/blob/main/SECURITY.md) e use o [canal privado](https://github.com/kenzofujimoto/openems-server/security/advisories/new). Evite detalhes sensíveis em relatos públicos. |

## Descrever um caso reproduzível

Um relato de filtro web pode usar este exemplo fictício.

> Em um grupo isolado, publiquei uma regra Simples para `example.net`. O agente confirmou a versão nova. Uma consulta DNS nova para `www.example.net` continuou resolvendo normalmente. Eu esperava uma resposta de bloqueio. O domínio de controle permaneceu acessível.

Acrescente o modo do agente, as versões do servidor e do console e o estado depois de reverter a regra. Remova tokens, convites, caminhos pessoais, nomes reais e identificadores das capturas. Use a [simulação local](inicio.md) para demonstrar um problema visual.

## Enviar uma correção

1. Crie uma branch com uma mudança pequena. Para mudanças de comportamento, registre primeiro um teste que reproduza a falha.
2. Faça a correção e execute as [verificações de desenvolvimento](desenvolvimento.md). Se alterar o manual, atualize os dois idiomas.
3. Abra um pull request como **draft**. Relacione o relato e descreva os testes, eventuais limitações e o impacto sobre políticas, atualização ou remoção do agente.
4. Antes de pedir revisão, confira o resultado do CI e registre como desfazer a mudança. Se um teste exigiu uma VM ou equipamento que você não tinha, indique o que ficou pendente.
