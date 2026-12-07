// Build a login URL that brings the user back to the page they tried to open.
export function loginPath() {
  return "/login?next=" + encodeURIComponent(location.pathname + location.search);
}

// Send JSON or FormData requests to CyberSahay API routes and return parsed JSON.
export async function api(url, method = "GET", data, { timeoutMs } = {}) {
  const signal = timeoutMs ? AbortSignal.timeout(timeoutMs) : undefined;
  let response;
  try {
    const options = { method, cache: "no-store", signal };
    if (data instanceof FormData) {
      options.body = data;
    } else if (data !== undefined) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(data);
    }
    response = await fetch(url, options);
  } catch {
    throw new Error(signal?.aborted ? "requestTimedOut" : "offline");
  }

  const json = await response.json().catch(() => {
    if (signal?.aborted) {
      throw new Error("requestTimedOut");
    }
    return {};
  });
  if (!response.ok) {
    if (response.status === 401 && url !== "/api/account") {
      location.assign(loginPath());
    }
    const message = typeof json.error === "string" ? json.error : "offline";
    const error = new Error(message);
    error.status = response.status;
    throw error;
  }

  return json;
}
