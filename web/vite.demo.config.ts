import { cpSync } from "node:fs";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const outDir = local("../site/product/console/");

export default defineConfig({
  root: local("./demo/"),
  base: "/openems/product/console/",
  publicDir: local("./public/"),
  resolve: { alias: { "@": local("./src/") } },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "copy-demo-brand",
      // Whitelist assets so the development mock worker is never published.
      writeBundle() {
        cpSync(local("./public/brand/"), local("../site/product/console/brand/"), { recursive: true });
      },
    },
  ],
  build: { outDir, emptyOutDir: true, copyPublicDir: false },
});
