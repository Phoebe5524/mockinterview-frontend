const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");

export async function apiRequest(path: string, init?: RequestInit) {
  const response = await fetch(`${apiBaseUrl}${path}`, init);

  if (!response.ok) {
    const message = await response.text().catch(() => "");
    throw new Error(message || `请求失败，状态码：${response.status}`);
  }

  return response;
}
