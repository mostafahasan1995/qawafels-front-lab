// Runs once when the server process boots (nodejs runtime only).
// Routes Next's server-side fetch() through an HTTP proxy when one is
// configured via HTTP_PROXY/HTTPS_PROXY/NO_PROXY (e.g. local dev machines
// behind a corporate/local forwarder). No proxy env = no-op.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const httpProxy = process.env.HTTP_PROXY ?? process.env.http_proxy;
  const httpsProxy = process.env.HTTPS_PROXY ?? process.env.https_proxy;
  if (!httpProxy && !httpsProxy) return;

  const { setGlobalDispatcher, EnvHttpProxyAgent } = await import("undici");
  setGlobalDispatcher(
    new EnvHttpProxyAgent({
      httpProxy,
      httpsProxy,
      noProxy: process.env.NO_PROXY ?? process.env.no_proxy,
    }),
  );
}