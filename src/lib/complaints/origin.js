// Browser requests carry an Origin or Fetch Metadata. Keep command-line clients compatible.
export function invalidComplaintOrigin(request) {
  const origin = request.headers.get("origin");
  const ownOrigin = process.env.APP_ORIGIN || new URL(request.url).origin;
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
    (origin && origin !== ownOrigin && origin !== new URL(request.url).origin)) {
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  }
  return null;
}
