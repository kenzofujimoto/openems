# Open the console

Use the simulator to explore the menus. Start a lab server to enroll a device or verify a policy on Windows. Run the commands from the root of your [OpenEMS](https://github.com/kenzofujimoto/openems-server) checkout.

## Explore the console with sample data

Install Node.js 24 with npm. Run these commands in a terminal.

```bash
cd web
npm ci
npm run dev:mock
```

Open the address Vite prints, using the `/panel/` path. Look for **Local simulation** (**Simulação local**). The mock API starts an administrator session automatically. You can review a policy change without sending commands to real devices. Press **Ctrl+C** in the terminal to stop the simulator.

<figure markdown="span">
![Console overview with the device summary and policy coverage](../images/en/overview.png)
<figcaption>Overview · English preview with sample data. Eight of the ten devices have acknowledged the policy.</figcaption>
</figure>

## Change the console language

In the `feature/international-console` development preview, open **Language** in the header and select **English** or **Português (BR)**. The browser saves the preference locally. If storage is unavailable, the change lasts for the current session. The documentation language selector is independent of the console.

## Start a lab server

Use Docker with Compose, PowerShell, and a project directory without an existing `.env` file. Return to the project root if you just ran the simulator. The script generates local credentials and displays them once. Save them in a vault. Keep the output private and the `.env` file out of Git.

```powershell
.\deploy\new-env.ps1
docker compose up -d --build
docker compose ps
```

1. Check that the server, PostgreSQL, and Redis are running. If the server fails to start, review the Compose output locally before proceeding.
2. Open [http://localhost:8013/panel/](http://localhost:8013/panel/) on the same computer. Sign in with the generated administrator account.
3. In **Overview**, check the lab data. A new installation may have an empty device list.
4. [Create a test group](grupos.md) before you [install the agent](windows.md).

!!! warning "If the agent runs on another computer"
    `localhost` refers to the device itself. Set `OPENEMS_BASE_URL` to an HTTPS origin the agent can reach. Configure a trusted certificate and route traffic to the server. Setting the variable alone does not configure TLS.

Run `docker compose stop` to stop services while keeping their data volumes. Use `docker compose start` to resume. [Revert test policies](diagnostico.md) before shutting down a lab with active agents. An offline device may keep enforcing its last valid policy.
