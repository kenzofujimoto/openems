# Instalar e cadastrar o agente Windows

Este roteiro cobre uma instalação nova do **OpenEMS 1.0.0 x64** em Windows 11 Pro ou Enterprise Evaluation. Em uma máquina já cadastrada, preserve a identidade e os modos ativos. Siga o [roteiro de atualização e recuperação](https://github.com/kenzofujimoto/openems-server/blob/main/docs/local-windows-pilot.md).

## Preparar a máquina

1. Use uma VM de laboratório com acesso administrativo, ponto de restauração ou snapshot e uma forma de recuperar o acesso local. Confirme que você consegue autorizar uma desinstalação.
2. Registre o DNS dos adaptadores, o estado do arquivo `hosts`, as raízes de confiança do usuário e da máquina e as políticas de aplicativos e USB. Guarde essas informações em local protegido para comparar após a remoção.
3. Confirme que o [grupo Piloto](grupos.md) está publicado sem restrições. Confira as regras automáticas e se o Windows alcança a origem HTTPS do servidor.
4. Obtenha o MSI pelos [downloads do projeto](https://github.com/kenzofujimoto/openems-server/releases) ou com o operador do servidor. Para o pacote configurado, confira o MSI após extrair o arquivo, antes de executar o script.

```powershell
Get-FileHash -LiteralPath .\openems-agent.msi -Algorithm SHA256
```

Compare o resultado com o hash do MSI de produção no [recibo da versão 1.0.0](https://github.com/kenzofujimoto/openems-server/blob/main/validation/windows-v1-rc2-candidate-2026-12-21.json). Se houver diferença, interrompa a instalação. O MSI dessa versão está sem assinatura de distribuição.

## Escolher o tipo de instalação

Em **Configurações → Convites e instalador Windows**, defina **Grupo do convite** como `Piloto`, **Máximo de usos** como `1` e **Validade em segundos** como `3600` para uma hora. Escolha **um** dos caminhos abaixo.

### Cadastro com pacote configurado

Quando o servidor dispõe do MSI e da URL pública, clique em **Baixar pacote configurado**. O ZIP já contém um convite. Extraia-o em uma pasta protegida, confira o hash do MSI e execute `.\install.ps1` como administrador. Depois, remova as cópias do pacote e do script que contêm o convite.

O pacote configurado informa servidor, convite e grupo ao instalador. Para os exercícios de categorias e página HTTPS, use a instalação com os modos explícitos a seguir em uma máquina nova.

### Instalação com filtro DNS e página HTTPS

!!! warning "Escolha o modo antes de instalar"
    Use uma VM nova e isolada para este exercício. Na versão 1.0.0, omitir `DNSFILTER` em uma atualização preserva o modo anterior. Não use uma máquina já cadastrada para alternar temporariamente entre o arquivo `hosts` e o filtro DNS.

1. Clique em **Gerar convite**. Use **Copiar convite** e guarde-o imediatamente no cofre. Ao selecionar **Ocultar convite** ou sair da tela, o valor deixa de estar disponível.
2. Em uma sessão elevada no diretório do MSI, configure a implantação com as propriedades abaixo. Use um mecanismo de instalação que proteja o valor do convite. Evite gravá-lo no histórico, em registros de instalação ou em tickets.
3. Execute a instalação pelo Windows Installer. O modo HTTPS instala uma autoridade local para exibir a página de bloqueio. Faça isso somente no ambiente autorizado.

| Propriedade do MSI | Valor no exercício |
| --- | --- |
| `SERVER` | Origem do servidor, por exemplo `https://ems.example.org`. Substitua pelo endereço real, sem `/panel/`. |
| `INVITATION` | Convite de uso único fornecido ao instalador pelo operador |
| `VDOM` | `Piloto`, igual ao grupo do convite |
| `DNSFILTER` | `1` para filtrar as consultas DNS |
| `BLOCKPAGEHTTPS` | `1` para habilitar a página de bloqueio HTTPS e HTTP |

## Confirmar o cadastro

```powershell
Get-Service -Name openems-agent
```

Espere **Running**. Em **Dispositivos**, localize a máquina e confira inventário, grupo efetivo e versão aplicada. A confirmação do agente, chamada **ACK**, deve corresponder ao perfil publicado. Reinicie a VM e verifique de novo o serviço, o DNS e a confiança do navegador.

Se o convite expirar, revogue-o se ainda estiver ativo e gere outro. Revogar o convite preserva os cadastros já concluídos. Se faltar um ACK, [investigue a aplicação](diagnostico.md) antes do [primeiro bloqueio](dominios.md).
