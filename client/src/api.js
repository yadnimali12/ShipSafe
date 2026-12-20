const apiBaseUrl = (import.meta.env.VITE_API_URL || "http://localhost:5000")
  .replace(/\/+$/, "");

export async function apiRequest(path, { method = "GET", body } = {}) {
  let response;
  try {
    response = await fetch(`${apiBaseUrl}/api${path}`, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(`Could not reach the ShipSafe API at ${apiBaseUrl}. Check the API server and VITE_API_URL.`);
  }

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const details = Array.isArray(result.details)
      ? result.details.map(({ path: field, message }) => `${field}: ${message}`).join("; ")
      : "";
    throw new Error([result.error || `Request failed (${response.status})`, details].filter(Boolean).join(" — "));
  }
  return result;
}
