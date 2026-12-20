Everything in the app goes through the backend's HTTP API, which you can use directly.

| What | Where |
|---|---|
| **Base URL** | `{{SERVER_URL}}` |
| **Swagger UI** (try endpoints in the browser) | [{{SERVER_URL}}/docs]({{SERVER_URL}}/docs) |
| **ReDoc** (reference layout) | [{{SERVER_URL}}/redoc]({{SERVER_URL}}/redoc) |
| **OpenAPI schema** (for code generators) | [{{SERVER_URL}}/openapi.json]({{SERVER_URL}}/openapi.json) |

### Authentication

Public endpoints, such as the Scorer list, Leaderboards and evaluation leaderboards, need no sign-in. Endpoints that act for a user, such as submitting, starting a Comparison or voting, expect the Auth0 bearer token the web app signs in with, in an `Authorization: Bearer <token>` header. There are no personal API keys yet.
