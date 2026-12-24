# Piloto local no Windows

[English](local-windows-pilot.md)

**OpenEMS 1.0.0 x64** · [Piloto físico no Windows 11 Pro](../validation/windows-v1-rc2-pilot-2026-12-23.json) · [Testes em VM](vm-acceptance-guide.pt-BR.md) · [Downloads](https://github.com/kenzofujimoto/openems-server/releases)

O piloto usou Windows 11 Pro x64 e a VM usou Windows 11 Enterprise Evaluation. O aceite não cobre outras edições do Windows. A imagem do servidor é Linux amd64.

O piloto físico exige um novo backup protegido e a conferência do cadastro original. Confira a [matriz](../ACCEPTANCE.md) antes de instalar. O agente Windows vem de `bf380b2`. A [imagem do servidor com o painel atualizado](../validation/windows-v1-rc2-panel-9703f56-2026-12-23.json) vem de `9703f56`. Verifique os oito hashes em `schema_migrations` antes de atualizar um banco existente. A imagem validada usa CRLF nos scripts 001 a 007 e LF no 008. Se houver divergência, preserve o histórico e investigue os arquivos originais. O instalador está sem assinatura de distribuição. A versão 1.0.1 serve exclusivamente para testar a atualização no laboratório.

## Conferir o instalador

Compare a saída deste comando com o SHA-256 do MSI de produção publicado no [recibo do RC2](../validation/windows-v1-rc2-candidate-2026-12-21.json). Interrompa a instalação se houver diferença.

```powershell
Get-FileHash -LiteralPath .\openems-agent.msi -Algorithm SHA256
```

```text
2361976b6de6587bf698983ee5ed5b567355ae17db8a9c943b596c3a9e7aa2c9
```

## Atualizar uma máquina já cadastrada

1. Preserve o mesmo servidor, a identidade, os modos ativos e as permissões. Confirme o acesso à administração existente e a disponibilidade da remoção autorizada.
2. Faça um novo backup protegido antes da alteração. Inclua MSI anterior, executável instalado, configuração, estado, autoridade local, políticas, DNS, hosts e raízes dos dois repositórios. Se o UAC usar outra conta, confira o contexto do usuário original. Não inclua credenciais, material privado ou registros brutos no GitHub.
3. Comprove a recuperação em ambiente isolado com dados sintéticos. Na instalação 0.1.0 observada, o executável do MSI em cache difere do arquivo em uso. A recuperação exige remover a versão nova com autorização, reinstalar o MSI anterior e restaurar o executável preservado, os dados e as permissões. A atualização direta para uma versão inferior é recusada.
4. Após o reinício do ambiente de ensaio, confirme o hash original, o serviço automático em execução, o ACK da política, o TLS e a limpeza. Interrompa o piloto se o ensaio ou o backup estiver incompleto.
5. Com os critérios atendidos, atualize a instalação preservando o cadastro existente. Confirme a identidade, a versão, o inventário e a política efetiva. Prossiga para a observação do piloto.

## Preparar uma instalação nova

1. Confira o resultado atual na [matriz de aceite](../ACCEPTANCE.md), incluindo a comparação final das raízes e a regressão das ações web. Registre a revisão do servidor e o hash do instalador escolhido.
2. Use um servidor de laboratório com PostgreSQL e Redis próprios. Crie um grupo exclusivo, como PilotLocal, com uma política vazia. Confira as regras de atribuição para que a máquina receba esse grupo efetivo.
3. Gere no painel um convite de uso único para esse grupo. Preserve o acesso administrativo ao servidor e a chave de recuperação da remoção no cofre local.
4. Registre o estado inicial do DNS dos adaptadores, o hash do hosts, as raízes LocalMachine e CurrentUser, e as políticas existentes de aplicativos e USB. Faça o backup habitual dos arquivos de trabalho.
5. Confirme no laboratório a liberação da política, a remoção MSI com código 0 e a restauração dos itens gerenciados. Mantenha esse resultado junto ao recibo do pacote.

Faça a instalação elevada com o MSI conferido, o endereço do servidor de laboratório e o convite de uso único. O instalador aceita SERVER, INVITATION, VDOM e DEVID. Os parâmetros e as condições estão na [definição do MSI](../agent-rs/installer/openems-agent.wxs).

## Observar o piloto

Confira o cadastro, o inventário e o grupo efetivo. Em uma máquina nova, confirme uma política vazia. Em uma atualização, registre a política vigente, preserve os controles existentes e confirme a aplicação de uma política equivalente. Depois aplique um caso por vez em domínios e arquivos de teste controlados. Confira o ACK, o efeito local e o evento recebido no servidor antes de avançar.

Em instalações novas, a página HTTPS usa `BLOCKPAGEHTTPS=1` e o modo DNS usa `DNSFILTER=1`. Em atualizações, preserve os modos anteriores. Registre os parâmetros efetivamente usados. Uma alteração de modo durante o piloto precisa de uma nova verificação do DNS, dos navegadores e da remoção.

Use as matrizes existentes de [ações web](web-filter-actions-acceptance.pt-BR.md) e [controles em VM](vm-acceptance-guide.pt-BR.md) para escolher os casos já reproduzidos. Introduza aplicativos e USB somente depois de validar a liberação do caso anterior.

Após o reinício do Windows, confira novamente serviço, inventário, política efetiva, resolução DNS e confiança TLS nos navegadores.

## Encerrar e recuperar

1. Publique a liberação das políticas e confirme o ACK da máquina.
2. Libere a desinstalação do grupo de piloto ou gere um código de uso único no painel.
3. Remova pelo Windows Installer, usando UNINSTALLCODE quando o agente exigir o código. Preserve o código fora dos relatórios e do histórico de comandos.
4. Confira o retorno do MSI, a ausência do serviço, watchdog e processos do agente, as regras gerenciadas de DNS e firewall, o hosts original e a ausência da raiz do OpenEMS.
5. Compare as leituras finais com o baseline e registre diferenças externas separadamente para investigação. A guarda do aceite exige a igualdade exata das raízes.

## Reinstalar preservando o cadastro

Se o objetivo for voltar à política vigente, mantenha uma cópia protegida dos dados e reserve uma janela para a interrupção dos bloqueios. No piloto, o MSI removeu o serviço, a tarefa e a autoridade local. A configuração e o estado permaneceram em disco. Antes de reinstalar, confira a integridade desses arquivos e a identidade do servidor. Se houver diferenças, interrompa o procedimento e recorra ao backup. Uma remoção do MSI não apaga todos os dados do dispositivo.

No piloto em modo hosts, a reinstalação usou a origem original em `SERVER`, com `BLOCKPAGE=1 BLOCKPAGEHTTPS=1` e sem convite novo. Não ative o modo DNS nem a antiburla durante a recuperação de um dispositivo que não os usava. O MSI gera uma nova autoridade HTTPS. Confira a ausência da raiz anterior, a igualdade das demais raízes e a cadeia de confiança das páginas locais. Exija nova confirmação da política, o inventário no mesmo cadastro e os dois binários correspondentes ao manifesto.

O instalador está sem assinatura de distribuição. O piloto local deve registrar a origem e os hashes dos arquivos usados. Uma futura assinatura pública terá um recibo próprio e uma nova verificação do instalador assinado.
