/**
 * Wait for the API and its database-backed readiness check before submitting
 * a non-idempotent customer order. A failed readiness probe never sends POST.
 */
export async function waitForApiReady(api, options = {}) {
  const {
    fetchImpl = fetch,
    sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    attempts = 5,
    timeoutMs = 10_000,
    delayMs = 2_500,
  } = options;
  const base = String(api || "").replace(/\/+$/, "");
  if (!base || !Number.isInteger(attempts) || attempts < 1) return false;

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetchImpl(base + "/health", {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });
      const health = await response.json().catch(() => ({}));
      if (response.ok && health?.ok === true && health?.status === "ready") {
        return true;
      }
    } catch {
      // A cold-start timeout or network failure is retried below. Do not expose
      // provider internals or issue an order POST until readiness is confirmed.
    } finally {
      clearTimeout(timeout);
    }

    if (attempt + 1 < attempts) await sleep(delayMs);
  }
  return false;
}
