/**
 * Static entry for MedPro on Visual Learning. The original runs on Next.js with its REST
 * API in a Node server. Here the very same router (lib/server/api.ts) and database code
 * (lib/server/db.ts) run in the page: fetch calls to /api/v1/... are answered in the
 * browser by an in-memory SQLite (sql.js), so the API Inspector still shows each request,
 * its checks and the exact SQL. Data resets on reload, as it did on a server restart.
 */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "../app/globals.css";
import { loadSqlite } from "./sqlite";
import { handle } from "@/lib/server/api";
import { ClientApp } from "@/components/ClientApp";

const realFetch = window.fetch.bind(window);

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (raw.startsWith("/api/v1")) {
    // A fixed origin: the page itself may be about:srcdoc, which can't anchor a URL.
    const url = new URL(raw, "https://medpro.local");
    const segments = url.pathname.replace(/^\/api\/v1\/?/, "").split("/").filter(Boolean);
    return handle(new Request(url, init), segments);
  }
  if (raw.startsWith("/api/read-image")) {
    return Response.json(
      { ok: false, setup: true, error: "Reading a photo needs Claude on a server, which this copy doesn't have. Try the sample prescription." },
      { status: 503 },
    );
  }
  return realFetch(input, init);
};

await loadSqlite();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ClientApp />
  </StrictMode>,
);
