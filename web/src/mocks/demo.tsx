import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient } from "@tanstack/react-query";
import { createHashHistory } from "@tanstack/react-router";
import { App } from "@/app/App";
import { demoFetch } from "./demoFetch";

const root = document.getElementById("root");
if (!root || import.meta.env.MODE !== "mock") throw new Error("Invalid simulation build");
window.fetch = demoFetch;
const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
// Hash navigation keeps every refresh on the same GitHub Pages file.
const history = createHashHistory();
createRoot(root).render(
  <StrictMode>
    <App queryClient={client} history={history} />
  </StrictMode>,
);
