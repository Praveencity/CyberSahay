// Browser requests carry an Origin or Fetch Metadata header.
// Keep command-line and server-side test clients compatible when neither header is sent.
function normalizeOrigin(value) {
  if (!value || typeof value !== "string") {
    return null;
  }
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

export function invalidRequestOrigin(request) {
  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  const originHeader = request.headers.get("origin");
  if (!originHeader) {
    return null;
  }

  const requestOrigin = normalizeOrigin(request.url);
  const configuredOrigin = normalizeOrigin(process.env.APP_ORIGIN);
  const hostHeader = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const fallbackProto = requestOrigin?.startsWith("https:") ? "https" : "http";
  const forwardedProto = request.headers.get("x-forwarded-proto") || fallbackProto;
  const firstHost = hostHeader ? hostHeader.split(",")[0].trim() : "";
  const hostOrigin = firstHost ? normalizeOrigin(`${forwardedProto}://${firstHost}`) : null;
  const allowedOrigins = [requestOrigin, configuredOrigin, hostOrigin].filter(Boolean);

  if (!allowedOrigins.includes(originHeader)) {
    return Response.json(
      { error: "Invalid request origin." },
      { status: 403 }
    );
  }

  return null;
}
