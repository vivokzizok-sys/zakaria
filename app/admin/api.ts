// The server verifies the HttpOnly session on every request.
export async function api<T>(path: string, body?: object, method = body ? "POST" : "GET"): Promise<T> {
  const upload = body instanceof FormData;
  let response: Response;
  try {
    response = await fetch("/api/" + path, {
      method, cache: "no-store", credentials: "same-origin",
      headers: { "X-Studio": "1", ...(body && !upload ? { "Content-Type": "application/json" } : {}) },
      body: upload ? body : JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });
  } catch {
    throw new Error("تعذّر الاتصال بالخادم. تحقق من الشبكة وأعد المحاولة.");
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && path !== "session") location.replace("/admin/login");
    throw new Error(result?.error || "تعذّر تنفيذ العملية. أعد المحاولة لاحقًا.");
  }
  return result;
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : "تعذّر تنفيذ العملية.";
}
