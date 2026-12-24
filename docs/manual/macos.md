# Instalar e avaliar o agente macOS

!!! warning "Modo de compatibilidade · Aceite em Mac pendente"
    Use um Mac de laboratório dedicado com recuperação verificada. A meta para macOS é a versão **1.3**. O uso do **candidato 1.1.0** nos exemplos não autoriza a distribuição. A assinatura do pacote por si só não comprova o aceite operacional.

A implementação atual usa um serviço do `launchd` executado como root. Avalie cadastro, sincronização, cache offline, bloqueio de domínios explícitos pelo `/etc/hosts` e encerramento por nome exato de processo. O usuário root pode interromper o serviço.

O filtro DNS por **Network Extension** e os controles de USB e pré-execução por **Endpoint Security** ainda não foram implementados. Deixe fora dos resultados aprovados o filtro por categoria, os bloqueios por editor ou hash, as restrições USB, a proteção contra adulteração do Windows e as notificações de bandeja. As extensões nativas exigem desenvolvimento adicional, permissões aprovadas, assinatura e testes em um Mac.

Avalie Apple silicon e Intel separadamente. Guarde os resultados de cada arquitetura.

## 1. Preparar o Mac

1. Use um Mac limpo em execução nativa arm64 ou x86_64. Confira o acesso à recuperação local e um backup externo restaurável. Se o Mac já estiver cadastrado, interrompa o procedimento e preserve a identidade e a configuração.
2. Prepare um [servidor de laboratório](inicio.md) com origem HTTPS confiável. Publique um perfil sem restrições para um [grupo](grupos.md) exclusivo chamado `MacLab`. Confira as atribuições automáticas.
3. Escolha dois domínios sob seu controle para substituir `example.net` e `example.org` nos exemplos. Confirme que ambos resolvem e registre o comportamento inicial. Guarde em local protegido o estado inicial de `/etc/hosts` e dos serviços existentes.
4. No Mac, abra a raiz da mesma revisão do repositório e execute o verificador como **usuário comum** com Python 3.11 ou superior. Use `--recovery-confirmed` somente após verificar a recuperação externa.

```bash
python3 -B -m deploy.lab_check macos --phase before-install --recovery-confirmed
```

Guarde o valor `baseline` do JSON fora do Mac. Atribua esse valor à variável `BASELINE` do terminal para as próximas verificações. Pare se algum pré-requisito falhar. O verificador informa a prontidão local. A aplicação da política exige um teste próprio.

## 2. Verificar o instalador

Se o operador já forneceu um PKG assinado e notarizado, prossiga para a verificação do pacote. Para preparar um candidato, o responsável pela entrega precisa do agente Mach-O nativo assinado com a identidade **Developer ID Application** da organização. Defina `OPENEMS_INSTALLER_IDENTITY` com a identidade **Developer ID Installer** disponível nas Chaves do Mac. Mantenha o material de assinatura e as credenciais de notarização fora do repositório.

No Mac de compilação, execute estes comandos na raiz do repositório com o binário assinado em `./openems-agent`.

```bash
codesign --verify --strict ./openems-agent
sh deploy/macos/build-package.sh ./openems-agent ./openems-agent.pkg
```

O empacotador lê a versão do candidato em `app/__init__.py` por meio de `tools/release_version.py`. Envie o PKG assinado para notarização usando o perfil do `notarytool` armazenado nas Chaves da organização. Aguarde a aprovação, anexe o comprovante ao pacote e registre o hash final. Proteja os arquivos temporários de compilação.

No Mac de laboratório, abra a pasta do PKG final e verifique o pacote antes da instalação.

```bash
shasum -a 256 ./openems-agent.pkg
pkgutil --check-signature ./openems-agent.pkg
xcrun stapler validate ./openems-agent.pkg
```

Compare o SHA-256 e a identidade de assinatura com o registro confiável da compilação. Se a verificação falhar, faltar o comprovante ou o Gatekeeper recusar o pacote, interrompa e devolva o arquivo ao responsável pela entrega. Mantenha as proteções do sistema ativas.

## 3. Instalar e configurar

```bash
sudo installer -pkg ./openems-agent.pkg -target /
pkgutil --pkg-info com.openems.agent
codesign --verify --strict /usr/local/libexec/openems-agent
plutil -lint /Library/LaunchDaemons/com.openems.agent.plist
```

Confira a versão no recibo `com.openems.agent` e a assinatura do binário instalado. O instalador cria diretórios privados e instala a definição do serviço. Configure a máquina antes de carregar o serviço.

Em **Configurações**, gere um convite de uso único para `MacLab`. Substitua a origem HTTPS e o ID de exemplo por um identificador único de laboratório. Execute apenas este bloco em uma **sessão Bash como root**. Digite o convite no campo oculto. Pare se a configuração falhar.

```bash
(
  set +x
  umask 077
  IFS= read -rs -p "Invitation " OPENEMS_INVITATION </dev/tty || exit 1
  printf "\n"
  test -n "$OPENEMS_INVITATION" || exit 1
  export OPENEMS_INVITATION
  /usr/local/libexec/openems-agent configure \
    --server https://ems.example.org --devid LAB-MAC-01 --vdom MacLab \
    --config-path /etc/openems/agent.json \
    --state-path /var/lib/openems/state.json
)
```

Mantenha `dns_filter`, `anti_bypass` e `block_page_https` desativados. Confira o proprietário root e as permissões `0700` em `/etc/openems` e `/var/lib/openems`. Verifique as permissões `0600` nos arquivos de configuração e estado à medida que surgirem. A configuração pode conter o convite até o cadastro. Volte à conta comum.

```bash
sudo launchctl bootstrap system /Library/LaunchDaemons/com.openems.agent.plist
sudo launchctl print system/com.openems.agent
```

Confira o estado do serviço localmente. Em **Dispositivos**, verifique a identidade, o grupo efetivo, a versão da política, o resumo criptográfico e a confirmação do agente (**ACK**). Em caso de falha de sincronização, examine `/var/log/openems-agent.log` em ambiente privado. O processo em execução por si só não confirma a aplicação da política.

## 4. Verificar o modo de compatibilidade

1. Em **Políticas → Filtro web → Domínios**, use **Bloquear site** para um único domínio controlado. Mantenha apenas bloqueios simples no perfil de teste. Regras ordenadas, curingas, categorias e monitoramento exigem recursos de DNS. Se o console indicar incompatibilidade, confira o [grupo](grupos.md) antes de continuar.
2. Publique, aguarde o novo ACK e consulte os dois nomes pelo resolvedor do sistema. Compare com o estado inicial.

```bash
dscacheutil -q host -a name example.net
dscacheutil -q host -a name example.org
```

### Conferir os resultados e a recuperação

1. Confira se o trecho gerenciado em `/etc/hosts` cobre o domínio de teste e sua variante com `www`. Com essa configuração, espere o mapeamento para `0.0.0.0`. O controle deve permanecer acessível. Confira se as outras entradas permanecem intactas.
2. Torne apenas o servidor de gestão inacessível. Reinicie o Mac e confirme que o `launchd` inicia o agente e que o bloqueio em cache continua ativo. Restabeleça a conexão, remova a regra de teste, publique, aguarde o ACK e confirme a resolução normal.
3. Em um ensaio separado, escolha um processo descartável com nome exclusivo. Confira o encerramento do processo em execução. Libere a regra e verifique se o processo volta a funcionar. Esse controle permite que o processo execute antes do encerramento.

## 5. Descarregar, remover e verificar

Restaure o perfil original e confirme o ACK. Com o serviço **ainda ativo**, execute a próxima verificação na raiz do repositório como usuário comum. Use a versão do pacote conferida na etapa 3.

```bash
python3 -B -m deploy.lab_check macos --phase before-removal --recovery-confirmed --version 1.1.0 --baseline "${BASELINE:?Set BASELINE}"
```

Descarregue o serviço antes de limpar o trecho gerenciado do arquivo hosts. Execute cada comando separadamente e pare em caso de erro.

```bash
sudo launchctl bootout system /Library/LaunchDaemons/com.openems.agent.plist
sudo /usr/local/libexec/openems-agent cleanup-hosts --config /etc/openems/agent.json
```

Confirme que o serviço foi descarregado e que `/etc/hosts` e a resolução dos dois domínios voltaram ao estado inicial. Se houver divergência, preserve o binário e o estado privado para recuperação. Caso contrário, confira se os arquivos pertencem ao pacote e remova **somente** o binário e a definição do serviço instalados no Mac de laboratório.

```bash
sudo rm /usr/local/libexec/openems-agent /Library/LaunchDaemons/com.openems.agent.plist
```

```bash
python3 -B -m deploy.lab_check macos --phase after-removal --baseline "${BASELINE:?Set BASELINE}"
```

Mantenha protegidos os diretórios privados de cadastro e estado. O recibo do instalador pode permanecer após a remoção dos arquivos. Confira separadamente a ausência do processo, do binário e da definição do serviço.

Registre o sistema e a arquitetura, o hash do pacote, a assinatura e a notarização, as versões das políticas, os ACKs, o reinício, a liberação e a restauração. Mantenha em sigilo identificadores reais, endereços, tokens, detalhes das Chaves e registros brutos. Confira os [limites de entrega no macOS](https://github.com/kenzofujimoto/openems-server/blob/main/deploy/macos/SUPPORT.md) e o [escopo da versão](releases.md) antes de declarar qualquer resultado de aceite.
