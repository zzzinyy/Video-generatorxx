export async function parseApiJsonResponse<T extends { ok?: boolean; error?: string }>(
  res: Response
): Promise<T> {
  const text = await res.text();
  if (!text || !text.trim()) {
    throw new Error(
      `El servidor devolvió una respuesta vacía (HTTP ${res.status}). Si acabas de actualizar el backend, reinicia el servidor (npm run dev).`
    );
  }
  let parsed: T;
  try {
    parsed = JSON.parse(text) as T;
  } catch {
    throw new Error(
      `Respuesta no JSON del servidor (HTTP ${res.status}): ${text.slice(0, 180)}`
    );
  }
  if (!res.ok || parsed.ok === false) {
    throw new Error(parsed.error || `Error del servidor (HTTP ${res.status}).`);
  }
  return parsed;
}
