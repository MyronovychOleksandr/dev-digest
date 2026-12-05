---
name: test-conventions
description: Flag tests that break the repository's test layout and tooling rules.
type: custom
---

# Test conventions

Flag a new or changed test that does not follow these rules:

- the runner is Vitest: no Jest-only APIs;
- a test that needs a database is named `*.it.test.ts`; a unit test is not;
- a component test lives beside the component as `<Name>.test.tsx`; no
  `__tests__/` folders;
- UI tests query by role, label or text, not by CSS class or DOM structure;
- a test name states the behaviour ("rejects an empty body"), not the function
  name or "works".

Report these as SUGGESTION unless the broken rule makes the test not run at all.
