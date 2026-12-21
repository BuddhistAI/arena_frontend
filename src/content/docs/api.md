Everything in the app goes through the backend's HTTP API, which you can use directly.

| What | Where |
|---|---|
| **Base URL** | `{{SERVER_URL}}` |
| **Swagger UI** (try endpoints in the browser) | [{{SERVER_URL}}/docs]({{SERVER_URL}}/docs) |
| **ReDoc** (reference layout) | [{{SERVER_URL}}/redoc]({{SERVER_URL}}/redoc) |
| **OpenAPI schema** (for code generators) | [{{SERVER_URL}}/openapi.json]({{SERVER_URL}}/openapi.json) |

### Authentication

Public endpoints, such as the Scorer list, Browse evaluations and evaluation leaderboards, need no sign-in. Endpoints that act for a user, such as submitting, starting a Comparison or voting, expect the Auth0 bearer token the web app signs in with, in an `Authorization: Bearer <token>` header. There are no personal API keys yet.

### External AI assistants

For an assistant helping a user create an evaluation, read [Choose a method and prepare data](/docs#evaluation-guide) and use the published OpenAPI schema to discover the real operation signatures. The user must authorize authenticated actions. Do not invent credentials or treat provider inference API keys as BuddhistAI authentication.

**Planned integration:** BuddhistAI aims to support creating evaluations directly from external assistants such as Claude and ChatGPT. The intended flow supports dataset validation, creating a draft, choosing models and grading criteria, checking costs and visibility, launching when authorized, checking progress and returning a link to the results. A dedicated external-agent authorization flow and MCP interface are proposed capabilities. Until available, use the current authenticated Studio workflow or the existing HTTP API with appropriate user authorization. Never claim that an evaluation was created or launched without a confirmed response or visible state.
