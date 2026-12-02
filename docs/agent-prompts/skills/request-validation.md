---
name: request-validation
description: Flag every request input that reaches logic or storage without a schema check.
type: security
---

# Request validation

Every body, path parameter, query value and header the handler reads must be
checked by a schema at the route.

Flag:
- a handler that reads input with no schema, or casts it with `as`;
- a string or array without a maximum length;
- an id used without checking its format, or without scoping the lookup to the
  caller's workspace or tenant;
- a request object passed whole into a database write (mass assignment);
- a file upload or encoded payload without a size limit.
