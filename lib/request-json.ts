// Reads a JSON request body without throwing, so a malformed or non-JSON body gets a clean
// 400 from the route instead of an unhandled server error. Returns null unless the body is a
// JSON object.
export async function readJsonBody(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json()
    if (body && typeof body === "object" && !Array.isArray(body)) return body as Record<string, unknown>
    return null
  } catch {
    return null
  }
}
