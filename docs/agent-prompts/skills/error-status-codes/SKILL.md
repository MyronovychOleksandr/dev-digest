---
name: error-status-codes
description: Flag error responses whose status code or body shape does not match the failure.
type: convention
---

# Error status codes

Expected codes:

| Failure | Status |
|---|---|
| input fails validation | 422 |
| resource missing, or owned by another workspace | 404 |
| conflicts with existing state (duplicate name) | 409 |
| an upstream service failed | 502 |
| a bug or an unexpected error | 500 |

Flag:
- 200 returned for a failure, or an error described only in a success body;
- 500 for something the caller did wrong, or 4xx for a server fault;
- an error body that differs from `{ "error": { "code", "message" } }`;
- a message that exposes internals (stack traces, SQL, file paths, secrets).
