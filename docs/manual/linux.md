# Instalar e avaliar o agente Linux

!!! warning "Somente laboratório · Aceite operacional pendente"
    Use uma **VM descartável com Debian 13 amd64** e acesso ao console de recuperação. A meta para Linux é a versão **1.2**. Os exemplos usam um pacote **candidato 1.1.2**. Gerar o pacote ou passar nas verificações locais não autoriza a distribuição.

Este roteiro cobre uma instalação nova do DEB com filtragem pelo DNS do sistema. A configuração muda o roteamento de DNS na VM. Um contêiner de compilação não comprova essas alterações nem o comportamento de USB físico. O usuário root pode parar o agente. A proteção contra adulteração do Windows, as políticas de DoH do navegador, o WFP e a cadeia de confiança da página HTTPS do Windows ficam fora deste ensaio.

## Resultados do RPM em laboratório

A [compilação 1.1.2 da revisão 90a8d08](https://github.com/kenzofujimoto/openems/commit/90a8d08da5fafaa1f0bbfa4a59c60fd8b2511ccc) passou pelos testes de ciclo de vida em VMs isoladas com Fedora 44 e AlmaLinux 10.3 x86_64. O ensaio usou uma API HTTP simulada. TLS, USBGuard, fapolicyd, assinatura do pacote e a compilação para Debian exigem validações próprias.

Restaure um snapshot limpo para cada RPM, mesmo que a versão seja igual. Em sistemas com SELinux, execute `ls -Z /etc/hosts` e `matchpathcon -V /etc/hosts` antes de testar o modo hosts. Pare se o rótulo divergir da política do sistema. O agente preserva o rótulo existente, inclusive se uma instalação anterior tiver deixado um valor incorreto.

## 1. Preparar a VM e registrar o estado inicial

1. Verifique se consegue restaurar um snapshot ou backup mantido fora da VM. Mantenha aberto um console independente para recuperar o acesso se o DNS falhar. Use uma VM limpa, sem cadastro anterior no OpenEMS.
2. Prepare um [servidor de laboratório](inicio.md) com origem HTTPS confiável e acessível à VM. Publique um perfil sem restrições para um [grupo](grupos.md) exclusivo chamado `LinuxLab`. Confira as atribuições automáticas.
3. Escolha um domínio de teste e outro de controle que resolvam normalmente na VM. Substitua `example.net` e `example.org` por nomes sob seu controle. Guarde em local protegido os resultados iniciais e as configurações existentes de DNS, USBGuard e fapolicyd.
4. Na VM, abra a raiz da mesma revisão do repositório e execute o verificador como **usuário comum** com Python 3.11 ou superior. Use `--recovery-confirmed` somente após verificar a recuperação externa.

```bash
python3 -B -m deploy.lab_check linux --phase before-install --recovery-confirmed
```

Guarde o valor `baseline` do JSON fora da VM e atribua-o à variável `BASELINE` do terminal para as próximas verificações. Interrompa o ensaio se algum pré-requisito falhar. O verificador lê o estado local. O serviço nativo funciona sem Python.

## 2. Conferir o pacote e o resolvedor

Use o pacote e o manifesto de uma mesma compilação confiável. Se precisar gerá-los, execute os comandos na raiz do projeto em uma máquina de compilação Linux amd64 com Rust, Cargo e Python. O agente e o auxiliar `openems-platform` precisam ser binários ELF de 64 bits da mesma arquitetura.

```bash
cargo build --locked --release --manifest-path agent-rs/Cargo.toml \
  --bin openems-agent --bin openems-platform
python3 deploy/linux/build_package.py --format deb \
  --agent agent-rs/target/release/openems-agent \
  --helper agent-rs/target/release/openems-platform --output dist/linux
```

O empacotador do candidato lê `app/__init__.py` por meio de `tools/release_version.py`. Compare a revisão, a versão, a arquitetura e o SHA-256 com o registro confiável da compilação. Transfira o DEB e o JSON correspondente de `dist/linux` para o laboratório. Na pasta do DEB, execute as verificações.

```bash
pkg=./openems-agent_1.1.2_amd64.deb
dpkg-deb --field "$pkg" Package Version Architecture
sha256sum "$pkg"
systemctl is-active systemd-resolved.service
resolvectl --version
resolvectl dns
resolvectl domain
```

O filtro DNS exige `systemd-resolved` na versão 256 ou posterior. Registre a saída de `resolvectl dns` e `resolvectl domain` antes de instalar. O servidor DNS global `127.0.0.1` ou uma rota global `~.` preexistente conflitam com o agente. Ao parar, o agente limpa temporariamente `Domains=` no próprio arquivo, recarrega a configuração com `SIGHUP`, remove o arquivo e recarrega de novo. Compare as duas saídas com os registros iniciais. O servidor gerenciado e a rota global `~.` devem desaparecer.

O agente cria `/etc/systemd/resolved.conf.d` com modo `0755` apenas se o diretório não existir. As permissões existentes são preservadas. O proprietário deve ser `root`, sem permissão de escrita para grupo e outros usuários. Se o resolvedor não puder ler e acessar o diretório, interrompa o teste e peça ao administrador que revise as permissões. Mantenha os diretórios privados do OpenEMS em `0700`.

Confirme que o `systemd-resolved` está ativo, que o sistema usa o resolvedor local padrão desse serviço e que o agente pode escutar em `127.0.0.1:53`. O servidor DNS de origem precisa estar fora do loopback. Uma rota `~.` em uma interface, por exemplo de uma VPN de túnel completo, conflita com a rota gerenciada. Pare se algum requisito falhar. O roteamento apenas pelo NetworkManager não tem suporte.

O empacotador também aceita `--format rpm` com `rpmbuild` nativo. RPM e arm64 precisam de avaliações próprias. As verificações Debian abaixo cobrem apenas esta VM.

Nos testes de atualização e reinstalação, parta de outro snapshot de uma VM já registrada. Confira a identidade do dispositivo, a ativação do serviço, o ACK da política e a recuperação do DNS após cada mudança. Avalie o RPM separadamente no Fedora e em uma VM compatível com RHEL.

## 3. Instalar e configurar

```bash
sudo apt install ./openems-agent_1.1.2_amd64.deb
```

A instalação inicial cria diretórios privados e uma unidade do systemd. O operador ainda precisa configurar o cadastro e ativar o serviço. Compare os hashes dos binários instalados com `agent_sha256` e `helper_sha256` do manifesto.

```bash
sha256sum /usr/bin/openems-agent /usr/libexec/openems-platform
```

Em **Configurações**, gere um convite de uso único para `LinuxLab`. Substitua a origem HTTPS e o ID de exemplo por um identificador único de laboratório. Execute apenas este bloco em uma **sessão Bash como root** na VM. Digite o convite no campo oculto. Pare se a configuração falhar.

```bash
(
  set +x
  umask 077
  IFS= read -rs -p "Invitation " OPENEMS_INVITATION </dev/tty || exit 1
  printf "\n"
  test -n "$OPENEMS_INVITATION" || exit 1
  export OPENEMS_INVITATION
  /usr/bin/openems-agent configure \
    --server https://ems.example.org --devid LAB-LINUX-01 --vdom LinuxLab \
    --config-path /etc/openems/agent.json \
    --state-path /var/lib/openems/state.json --dns-filter
)
```

Confira o proprietário root, as permissões `0700` em `/etc/openems` e `/var/lib/openems` e `0600` nos arquivos de configuração e estado à medida que surgirem. Proteja a configuração desde o início porque ela pode conter o convite. Volte à conta comum.

```bash
sudo systemctl enable --now openems-agent.service
systemctl is-active openems-agent.service
resolvectl dns
resolvectl domain
```

Confira se `Global: 127.0.0.1` é o único DNS global e se `~.` aparece nos domínios globais. Depois de parar o agente, verifique se `systemctl show openems-agent.service -p Result` retorna `Result=success` e confirme que o DNS global deixou de apontar para o agente.

Em **Dispositivos**, confira a máquina, o grupo efetivo e a confirmação (**ACK**) da versão publicada. Compare o resumo criptográfico aplicado e verifique se houve erros. Se a ativação falhar, examine o registro local do serviço em ambiente privado e confira a restauração do DNS antes de continuar.

## 4. Testar um controle por vez

[Publique um bloqueio simples](dominios.md) apenas para o domínio de teste. Aguarde o novo ACK. Compare as consultas abaixo pelo resolvedor do sistema com o estado inicial.

```bash
resolvectl query --type=A example.net
resolvectl query --type=A example.org
```

Espere a resposta de bloqueio no nome de teste e resolução normal no controle. Confira a tentativa e o horário em **Eventos**. Reinicie a VM e confirme o início automático. Com apenas o servidor de gestão inacessível, verifique se a política em cache continua funcionando. Restabeleça a conexão e confira a sincronização.

| Ensaio | Pré-requisitos e resultado esperado |
| --- | --- |
| Recuperação do DNS | Confira a resolução normal após parar o serviço e após uma falha controlada de inicialização em um snapshot separado. Confirme a retirada da rota gerenciada. |
| Locais de rede | Com o servidor inacessível, compare a seleção da política em duas redes conhecidas pelos sinais de CIDR, gateway e sufixo DNS. |
| Armazenamento USB | Use repasse físico, pendrive descartável e USBGuard ativo com `RuleFolder=/etc/usbguard/rules.d/`. Confira bloqueio e liberação por número de série. Teclado, mouse e dispositivos mistos de HID e armazenamento devem permanecer utilizáveis. |
| Execução de aplicativos | Com fapolicyd ativo, teste um caminho absoluto sem espaços ou uma regra SHA-256 com `integrity=sha256`. Para bloqueio por hash, teste um executável inofensivo e uma cópia renomeada. Depois, libere ambos. |
| Solicitações sem suporte | USB somente leitura, IDs de instância do Windows, regras de pré-execução por editor ou nome e bloqueios de rede por aplicativo não devem gerar ACK de aplicação bem-sucedida. O encerramento por nome exato de processo é uma alternativa separada. |

Confira as capacidades informadas pelo agente e os avisos de compatibilidade do servidor antes de cada publicação. Se houver regras ativas no arquivo principal do USBGuard ou regras anteriores com precedência em algum dos serviços, interrompa e investigue. Preserve as regras de segurança existentes. Registre a falta de hardware ou do serviço necessário como **não testado**.

## 5. Liberar, remover e conferir a restauração

Restaure a política original, aguarde o ACK e verifique o acesso. Execute a próxima verificação **com o agente ainda ativo**, na raiz do repositório como usuário comum. Use a versão conferida na etapa 2.

```bash
python3 -B -m deploy.lab_check linux --phase before-removal --recovery-confirmed --version 1.1.2 --baseline "${BASELINE:?Set BASELINE}"
```

Pare o serviço e consulte os dois nomes novamente. A ação `ExecStopPost` deve remover o arquivo gerenciado `/etc/systemd/resolved.conf.d/90-openems.conf`.

```bash
sudo systemctl stop openems-agent.service
resolvectl query --type=A example.net
resolvectl query --type=A example.org
```

Se a resolução divergir do estado inicial, suspenda a remoção e use o console de recuperação. Se o DNS voltou ao normal, remova o pacote e execute a verificação final.

```bash
sudo apt remove openems-agent
```

```bash
python3 -B -m deploy.lab_check linux --phase after-removal --baseline "${BASELINE:?Set BASELINE}"
```

Confira a ausência da unidade, dos binários e dos trechos de política gerenciados. Compare `/etc/hosts`, `/etc/resolv.conf` e as políticas de terceiros com o estado inicial. Mantenha protegidos os dados privados em `/etc/openems` e `/var/lib/openems`. Em um ensaio de recuperação separado, uma edição local em arquivo gerenciado deve levar à recusa da sobrescrita e à preservação do registro de recuperação.

Registre hash da compilação, sistema, versões de política, ACKs, efeito local, reinício e restauração. Exclua de relatórios públicos IDs reais, convites, estado privado, endereços internos e registros brutos. Consulte os [requisitos dos serviços Linux](https://github.com/kenzofujimoto/openems/blob/main/deploy/linux/SUPPORT.md) e o [escopo da versão](releases.md) antes de declarar qualquer resultado de aceite.
