export async function getErrorMessage(
  response: Response,
  fallback: string,
) {
  try {
    const body: unknown = await response.json();
    if (
      typeof body === "object"
      && body !== null
      && "message" in body
      && typeof body.message === "string"
    ) {
      return body.message;
    }
  } catch {
    return fallback;
  }
  return fallback;
}
