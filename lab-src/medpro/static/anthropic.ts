// This static copy has no server to keep an API key on, so Meena never calls Claude:
// constructing the client throws, askClaude() catches it, and the built-in matcher
// in lib/server/assistant.ts answers instead (the app's own no-key path).
class APIError extends Error {}
export default class Anthropic {
  static APIError = APIError;
  static AuthenticationError = class extends APIError {};
  static PermissionDeniedError = class extends APIError {};
  static RateLimitError = class extends APIError {};
  beta: never;
  constructor(_opts?: unknown) {
    throw new Error("No Claude client in the static build.");
  }
}
