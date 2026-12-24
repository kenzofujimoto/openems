# Preparar grupos e dispositivos

Neste exemplo, o grupo `Piloto` recebe uma máquina de teste. O nome é fictício. Use um grupo exclusivo para evitar que uma alteração de laboratório alcance outras máquinas.

## Publicar o primeiro perfil

1. Entre como administrador e abra **Políticas → Filtro web**.
2. Abra **Grupo → Novo grupo**. Em **Nome do novo grupo**, informe `Piloto` e clique em **Criar grupo**.
3. Confira o grupo selecionado. Para um piloto novo, mantenha o perfil sem restrições e clique em **Publicar política**.
4. Revise a primeira publicação e clique em **Confirmar publicação**. A indicação **sem dispositivos no grupo** é esperada nesta etapa.

O perfil reúne as regras do grupo. Um grupo ainda sem publicação precisa desse primeiro perfil para servir de destino. Para uma máquina nova, [gere o convite e instale o agente](windows.md). Para uma máquina cadastrada, use o procedimento a seguir.

## Mover uma máquina já cadastrada

<figure markdown="span">
![Lista de dispositivos com busca, filtros de grupo e estado da política](images/devices.png)
<figcaption>Dispositivos · Dados fictícios. Confira o nome e o grupo atual de cada máquina antes de movê-la.</figcaption>
</figure>

1. Em **Grupos**, selecione **Mover dispositivos**. Na lista de **Dispositivos**, busque pelo nome ou ID. Anote o grupo de origem e a versão aplicada.
2. Para uma máquina, escolha `Piloto` no seletor da coluna **Grupo**. Para várias, marque as linhas, selecione o destino em **Escolha um grupo** e clique em **Mover selecionados**.
3. Confira o grupo efetivo e a confirmação da política de destino na ficha da máquina. Se o dispositivo estiver offline, repita a verificação quando ele voltar.

A movimentação manual cria uma regra pelo nome da máquina com prioridade `1`. Se houver máquinas com o mesmo nome, confira o alcance antes de mover.

**Para desfazer**, restaure a atribuição manual anterior. Se a máquina seguia uma regra geral, exclua apenas a regra individual criada no teste em **Grupos → Regras automáticas**. Confira o grupo recalculado e a política aplicada.

## Atribuir por nome do dispositivo

O operador **começar com** requer as mudanças do [PR #37](https://github.com/kenzofujimoto/openems-server/pull/37) no console e no servidor. Use duas máquinas de laboratório sem atribuição manual. A comparação ignora diferenças entre letras maiúsculas e minúsculas.

<figure markdown="span">
![Tela de grupos com os grupos de dispositivos e as opções para atribuição automática](images/groups.png)
<figcaption>Grupos · Dados fictícios. Atribuições automáticas podem mudar o conjunto de máquinas que recebe cada perfil.</figcaption>
</figure>

1. Abra **Grupos → Regras automáticas → Nova regra**.
2. Em **Se**, selecione **Nome do dispositivo** e **começar com**. Informe `FIN-`. Neste exemplo, `FIN-01` deve corresponder e `LAB-01` deve ficar de fora.
3. Em **Então**, selecione `Piloto` em **Mover para o grupo**. Verifique na prévia se apenas as máquinas de teste mudariam de grupo.
4. Em **Opções avançadas**, confira a prioridade. O menor número tem precedência. A primeira regra ativa que atender a todas as condições define o grupo efetivo.
5. Clique em **Salvar regra**. Confira os dois dispositivos em **Dispositivos**, inclusive o que deveria ficar de fora.

Ao remover todas as condições, o console pede a confirmação de uma regra global. Mantenha a condição de nome neste exercício.

Para voltar ao estado anterior, remova a regra de teste ou restaure as condições originais. Confira os grupos recalculados e as versões aplicadas. [Veja como investigar uma confirmação pendente](diagnostico.md).
