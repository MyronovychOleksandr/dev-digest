---
name: dto-naming
description: Flag API field names that do not follow the naming the surrounding contract uses.
type: convention
---

# DTO naming

- Response DTO keys are snake_case (`created_at`, `skill_count`).
- Database columns are snake_case and their TypeScript keys camelCase; the mapper
  between row and DTO must translate, not leak camelCase onto the wire.
- A field that already has a camelCase name in a request (for example `agentId`)
  keeps it: do not rename it in passing.
- The same concept has the same name everywhere; flag a new synonym.
- Booleans read as a statement (`enabled`, `is_private`), not a verb.

Report naming only as SUGGESTION, unless the wrong name makes a client read a
missing field.
