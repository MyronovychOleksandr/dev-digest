---
name: test-isolation
description: Flag tests whose result depends on order, time, network or shared state.
type: convention
---

# Test isolation

A test must give the same result alone, in any order, and on a clean machine.

Flag:
- state shared between tests and not reset (module variables, database rows,
  global stubs, environment variables, fake timers);
- real network calls, real API keys, or the developer's own files and database;
- fixed sleeps used to wait for asynchronous work, instead of waiting for the
  condition;
- dependence on the current date, time zone or random values without controlling
  them.
