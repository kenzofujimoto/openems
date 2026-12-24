# Personalizar a página de bloqueio por grupo

!!! warning "Confira a versão do agente"
    O agente Windows 1.0.0 não exibe a personalização. Use uma máquina de laboratório com um agente que informe `block-page:v1`, servidor e console compatíveis. Os agentes antigos continuam a aplicar as regras web com a página integrada.

Uma página de bloqueio pode explicar por que o acesso foi negado e como pedir uma revisão. O perfil do grupo define o texto e a identidade visual. A decisão de bloquear o domínio continua no [filtro web](dominios.md).

## Preparar um exemplo para o grupo Piloto

1. Abra **Configurações → Página de bloqueio**. Selecione o [grupo de teste](grupos.md) e confira os dispositivos que usam o perfil. Guarde os valores atuais para restaurá-los depois.
2. Escolha um título curto e indique como solicitar uma revisão. Use um canal institucional autorizado. O texto fica visível para quem abre a página.
3. Confira o contraste das cores e a legibilidade da mensagem. Se incluir o logotipo, use uma imagem PNG que você tenha autorização para distribuir.

<figure markdown="span">
![Editor com organização, contato, cores, categoria e logotipo PNG ao lado da prévia](images/branding.png)
<figcaption>A empresa fictícia Example Labs usa o grupo Default do simulador. Selecione seu grupo de teste antes de publicar. O domínio e a categoria da prévia são exemplos.</figcaption>
</figure>

**Usar modelo RSM** preenche o rascunho com os dados dessa organização. Para outra empresa, informe os dados dela. Escreva a mensagem no idioma dos usuários. Mudar o idioma do console mantém o texto original.

| Campo do perfil `block_page` | Exemplo | Limite ou formato |
| --- | --- | --- |
| Organização (`organization`) | Laboratório de TI | 100 caracteres |
| Título (`title`) | Acesso bloqueado | 100 caracteres |
| Mensagem (`message`) | A política deste grupo restringe o acesso a este domínio. | 500 caracteres |
| Contato (`contact`) | Abra um chamado no portal de suporte. | 160 caracteres |
| Rodapé (`footer`) | Política de uso da rede | 160 caracteres |
| Cor primária e secundária (`primary_color`, `secondary_color`) | `#123254` e `#006ABF` | `#RRGGBB` |
| Logotipo (`logo_png`) | PNG da organização | Até 48 KiB e 1024 × 512 pixels. O perfil transmite o PNG em Base64. |
| Exibir categoria (`show_category`) | Ativado | Exibe a categoria quando disponível. |

## Verificar no dispositivo

1. Selecione **Publicar política**, revise o grupo e as máquinas afetadas e confirme. Confira a versão publicada e espere a confirmação do agente compatível.
2. Abra uma nova sessão do navegador e acesse um domínio de laboratório já bloqueado. Se usar HTTPS, confira a confiança da autoridade local. Verifique o domínio, o título, a mensagem, o contato e as cores.
3. Para verificar a categoria, use um [bloqueio por categoria](categorias.md). Uma regra explícita de domínio pode impedir que a decisão inclua uma categoria.
4. Confirme que um domínio permitido continua acessível e que outro grupo preserva a página anterior. A resposta HTTP da página local pode ser `200` mesmo quando o site está bloqueado. Confira o conteúdo.

## Restaurar a página anterior

Informe os valores salvos ou selecione **Restaurar padrão OpenEMS** se o grupo usava a página padrão. Publique a política e confirme a nova versão no dispositivo. Sem personalização, a prévia usa a página neutra do OpenEMS em inglês. Se você criou um bloqueio apenas para testar a página, remova também essa regra e [verifique a restauração](diagnostico.md).
