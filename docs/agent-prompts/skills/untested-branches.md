---
name: untested-branches
description: Flag every new or changed branch that no test in the diff exercises.
type: rubric
---

# Untested branches

For each condition the diff adds or changes, look for a test that takes each side.

Flag:
- a new `if` / `else`, `switch` case, ternary or early return with no test for it;
- a new error path (`throw`, `catch`, rejected promise, non-2xx response) that no
  test triggers;
- a changed boundary (`<` to `<=`, a new limit) with no test at the boundary;
- an empty list, `null`, `0` or `''` case the new code treats specially, untested.

Name the missing case concretely: the input and the expected outcome.
