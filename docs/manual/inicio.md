# Abrir o console

Para explorar os menus, use a simulação. Para cadastrar um dispositivo ou verificar uma política no Windows, inicie o servidor de laboratório. Os comandos partem da raiz de um clone do [OpenEMS](https://github.com/kenzofujimoto/openems-server).

## Explorar com dados fictícios

Instale Node.js 24 com npm e execute os comandos no terminal do projeto.

```bash
cd web
npm ci
npm run dev:mock
```

Abra o endereço que o Vite exibir com o caminho `/panel/`. Confira a indicação **Simulação local**. A API simulada já inicia uma sessão administrativa. Você pode revisar uma publicação sem enviar comandos a máquinas reais. Use **Ctrl+C** no terminal para encerrar.

<figure markdown="span">
![Visão geral do console com o resumo de dispositivos e a cobertura das políticas](images/overview.png)
<figcaption>Visão geral · Dados fictícios. Use a cobertura para identificar quantas máquinas confirmaram a política.</figcaption>
</figure>

## Mudar o idioma do console

Na prévia em desenvolvimento na branch `feature/international-console`, abra **Idioma** no cabeçalho e escolha **English** ou **Português (BR)**. O navegador armazena a preferência localmente. Se o armazenamento estiver indisponível, a escolha vale para a sessão atual. O seletor de idioma do manual é independente do console.

## Iniciar um servidor de laboratório

Use uma pasta de projeto sem `.env` anterior, Docker com Compose e PowerShell. Volte à raiz se acabou de executar a simulação. O script cria as credenciais locais e exibe os dados de acesso uma vez. Guarde-os em um cofre. Não compartilhe a saída nem adicione o `.env` ao Git.

```powershell
.\deploy\new-env.ps1
docker compose up -d --build
docker compose ps
```

1. Confira se o servidor, o PostgreSQL e o Redis estão em execução. Se o servidor falhar, verifique a saída do Compose localmente antes de prosseguir.
2. Abra [http://localhost:8013/panel/](http://localhost:8013/panel/) no mesmo computador e entre com o administrador gerado.
3. Em **Visão geral**, confira os dados do seu laboratório. Em uma instalação nova, a lista de dispositivos pode estar vazia.
4. [Crie um grupo de teste](grupos.md) e só então [instale o agente](windows.md).

!!! warning "Se o agente estiver em outro computador"
    `localhost` aponta para o próprio dispositivo. Para um laboratório em rede, configure a origem HTTPS acessível ao agente em `OPENEMS_BASE_URL` e providencie um certificado confiável e o encaminhamento ao servidor. Alterar a variável sozinha não configura o TLS.

Para interromper os serviços sem apagar os volumes, execute `docker compose stop`. Para retomar, execute `docker compose start`. [Reverta as políticas](diagnostico.md) antes de desligar um laboratório com agentes ativos. Um dispositivo offline pode continuar usando a última política válida.
