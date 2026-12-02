---
name: breaking-contract-change
description: Flag every change to a route or shared type that an unchanged client cannot handle.
type: rubric
---

# Breaking contract changes

Treat these as breaking unless the diff updates every caller:

- a route removed or renamed, or its method changed;
- a response field removed, renamed, retyped, or newly nullable or optional;
- a new required request field, or validation made stricter for an existing one;
- a changed status code for the same situation;
- an enum value removed, or a value added to a response enum that clients switch
  over exhaustively;
- a changed default, unit, ordering or pagination behaviour.

When the same contract exists in two copies (server and client), flag a change
made to only one of them.
