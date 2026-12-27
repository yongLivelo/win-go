/** Gives up after 8 seconds, because phones often lose the network silently. */
export const ask = async (url: string, method = "GET", text?: string) => {
  const abort = new AbortController();
  const limit = setTimeout(() => abort.abort(), 8000);
  try {
    const response = await fetch(url, {
      method,
      body: text,
      cache: "no-store",
      signal: abort.signal,
    });
    const body = response.ok ? await response.json() : null;
    return { status: response.status, body };
  } finally {
    clearTimeout(limit);
  }
};
