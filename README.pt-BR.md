<img src="docs/manual/brand/pulse.svg" width="58" alt="">

# OpenEMS

[Produto](https://kenzofujimoto.github.io/openems/product/) | [English](README.md) · [Manual em português](https://kenzofujimoto.github.io/openems/pt-br/)

**Servidor e agente de código aberto para gerenciar endpoints e aplicar políticas de rede, aplicativos e USB.**

[![CI da main](https://github.com/kenzofujimoto/openems/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/kenzofujimoto/openems/actions/workflows/ci.yml)
[![Security da main](https://github.com/kenzofujimoto/openems/actions/workflows/security.yml/badge.svg?branch=main)](https://github.com/kenzofujimoto/openems/actions/workflows/security.yml)
[![Licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-26725D)](LICENSE)

[Manual ilustrado](https://kenzofujimoto.github.io/openems/pt-br/) · [Baixar para Windows x64 · v1.0.0](https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0) · [Começar](#comece-pelo-painel) · [Arquitetura](#arquitetura) · [Estado do projeto](#estado-do-projeto) · [Documentação](docs/README.md) · [Contribuir](CONTRIBUTING.md)

![Painel de demonstração do OpenEMS com métricas de aplicação de políticas e gráfico de bloqueios por dia](docs/assets/panel-overview-demo.png)

*Visão geral do painel em modo de demonstração, com dados fictícios.*

## O que o OpenEMS faz

- **Administração centralizada.** Cadastro e inventário de endpoints, atribuição por grupo, publicação de políticas, confirmação de aplicação pelo agente e auditoria.
- **Controles no Windows.** Agente em Rust distribuído como MSI. Aplica filtro DNS, exibe páginas de bloqueio e controla aplicativos e armazenamento USB.
- **Política web.** Regras por domínio, categoria e horário, exceções, SafeSearch e modos Permitir, Bloquear e Monitorar. Os eventos DNS registram domínios observados.

## Comece pelo painel

O [guia de administração](https://kenzofujimoto.github.io/openems/pt-br/) acompanha a versão atual do console e o agente Windows 1.0.0. As capturas usam dados fictícios. Os roteiros incluem as verificações feitas no laboratório e como desfazer cada alteração.

| Quero… | Procedimento |
| --- | --- |
| Mover uma máquina ou criar uma regra por prefixo | [Grupos e dispositivos](https://kenzofujimoto.github.io/openems/grupos/) |
| Consultar o inventário e personalizar a página de bloqueio por grupo | [Inventário](https://kenzofujimoto.github.io/openems/inventario/) · [Personalização](https://kenzofujimoto.github.io/openems/personalizacao/) requer agente posterior ao 1.0.0 |
| Bloquear o YouTube e voltar à política anterior | [Teste no Chrome e Firefox](https://kenzofujimoto.github.io/openems/youtube/) |
| Bloquear categorias com uma exceção | [Jogos, Compras e Áudio e vídeo](https://kenzofujimoto.github.io/openems/categorias/) |
| Integrar um chamado sem entregar credenciais a um modelo | [Exemplo de automação](https://kenzofujimoto.github.io/openems/api/) e [contrato da CLI](docs/automation.md) |

### Bloquear um site por grupo

1. Abra **Políticas → Filtro web** e confira o grupo no canto superior direito.
2. Em **Domínios**, clique em **Bloquear site**, digite o domínio sem `https://` e escolha **Adicionar ao rascunho**. Use **Regra avançada** para definir exceções, monitoramento ou curingas.
3. Clique em **Publicar política** para revisar os dispositivos e as alterações. Se o painel apontar incompatibilidade, ajuste o rascunho antes de continuar.
4. Escolha **Confirmar publicação**. Acompanhe a versão e as confirmações dos dispositivos no topo. Um dispositivo offline pode confirmar quando voltar a se conectar.

<details>
<summary>Ver o filtro web em modo escuro</summary>

![Filtro web com seleção de grupo, confirmação por dispositivo e regras de domínio em uma simulação](docs/assets/panel-web-demo.png)

</details>

### Demonstração local

Com Node.js 24 e npm, rode o painel com a API simulada. Abra o endereço exibido pelo Vite em `/panel/` e confira a indicação **Simulação local**. A demonstração usa dados fictícios e uma sessão de administrador simulada.

```bash
cd web
npm ci
npm run dev:mock
```

### Laboratório com Docker

Na raiz do clone, com Docker Compose e PowerShell disponíveis, gere as credenciais do laboratório e inicie servidor, PostgreSQL e Redis.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\deploy\new-env.ps1
docker compose up -d --build
docker compose ps
```

Abra [localhost:8013/panel/](http://localhost:8013/panel/) e use o administrador gerado pelo script. Guarde a saída em local seguro e mantenha o `.env` fora do Git. Para parar o laboratório, use `docker compose stop`.

## Arquitetura

```mermaid
flowchart LR
    P[Painel React] -->|Administra políticas| S[Servidor FastAPI]
    A[Agente Rust] -->|Busca políticas e envia confirmações| S
    S -->|Persiste estado e auditoria| D[(PostgreSQL)]
    S -->|Entrega notificações| Q[(Redis)]
```

| Diretório | Responsabilidade |
| --- | --- |
| `app/` | API de gerenciamento e canal dos endpoints |
| `agent-rs/` | Agente nativo e integração com o sistema operacional |
| `web/` | Painel React servido em `/panel/` |
| `deploy/` | Instaladores, pacotes e roteiros de homologação |
| `agent/` | Implementação Python de referência |

## Estado do projeto

| Plataforma ou integração | Situação |
| --- | --- |
| Windows | [1.0.0 x64](https://github.com/kenzofujimoto/openems/releases/tag/v1.0.0) · MSI sem assinatura. Confira o hash antes de instalar. [Windows 1.1.2 e imagem do servidor](docs/manual/releases.md) em avaliação. · Windows 11 Pro e Enterprise Evaluation · [Instalação e recuperação](docs/local-windows-pilot.md) [Pacotes e hashes](validation/windows-v1-rc2-candidate-2026-12-21.json) · [Critérios de lançamento](ACCEPTANCE.md) |
| Linux | [Instalação e aceite em VM](docs/manual/linux.md) · [Requisitos dos serviços](deploy/linux/SUPPORT.md). O RPM 1.1.2 passou pelos testes de ciclo de vida no Fedora 44 e no AlmaLinux 10.3. Aceite operacional pendente. |
| macOS | [Instalação e aceite em um Mac de laboratório](docs/manual/macos.md) · [Limites de compatibilidade](deploy/macos/SUPPORT.md). Faltam o PKG assinado e notarizado e o teste em um Mac. |
| Extensão de navegador | Integração opcional com o agente em desenvolvimento. Depende do broker nativo. |

**Aceites do agente Windows** · [11/11 cenários DNS e 6/6 navegações TLS](validation/windows-v1-rc2-web-2026-12-21/review-ba750e4f1e5b-2b12192f5993.json) · [8/8 regras ordenadas](validation/windows-v1-rc2-ordered-2026-12-21.json) · [5/5 testes de resiliência](validation/windows-v1-rc2-resilience-2026-12-21.json) · [8/8 verificações do catálogo](validation/windows-v1-rc2-catalog-2026-12-22.json) · [10/10 verificações de aplicativos](validation/windows-v1-rc2-applications-attempt5-2026-12-22.json) · [8/8 verificações de USB físico](validation/windows-v1-rc2-usb-attempt4-2026-12-22.json)

**Edge no Windows Sandbox** · [SafeSearch 5/5](validation/windows-v1-rc2-edge-attempt2-2026-12-22.json) · [Antiburla 9/9](validation/windows-v1-rc2-edge-attempt3-2026-12-22.json)

**Servidor e painel** · [Imagem `9703f56` validada em ambiente isolado](validation/windows-v1-rc2-panel-9703f56-2026-12-23.json). O login, a publicação de política e a persistência passaram com PostgreSQL e Redis.

O instalador está sem assinatura de distribuição. O [piloto físico](validation/windows-v1-rc2-pilot-before-reboot-2026-12-23.json) confirmou a atualização, o inventário e a política. [Reinício verificado](validation/windows-v1-rc2-pilot-reboot-2026-12-23.json) com os dois bloqueios HTTPS ativos. [Remoção e reinstalação](validation/windows-v1-rc2-pilot-2026-12-23.json) concluídas com código MSI 0. O cadastro e a política foram preservados.

Veja a [matriz de aceite](ACCEPTANCE.md), o [roadmap desktop](ROADMAP.md) e o [PR de homologação Windows](https://github.com/kenzofujimoto/openems/pull/13) para acompanhar evidências, pendências e o alcance de cada teste.

## Documentação e contribuição

- [Índice por tarefa](docs/README.md) para guias de desenvolvimento, homologação e operação.
- [Como contribuir](CONTRIBUTING.md) e [como reportar uma vulnerabilidade](SECURITY.md).
- [Especificação de interoperabilidade](docs/reference/SPEC-INTEROP.md) para os endpoints, fluxos e limites da compatibilidade.

O OpenEMS é um projeto clean-room independente, sem afiliação com a Fortinet. A compatibilidade se baseia na interface documentada na especificação. Distribuído sob a [licença MIT](LICENSE).
