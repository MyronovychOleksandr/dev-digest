---
name: assertion-strength
description: Flag tests that would still pass if the behaviour they cover were broken.
type: rubric
---

# Assertion strength

Ask of each new or changed test: which bug would make it fail?

Flag:
- no assertion at all, or only "it does not throw";
- asserting only existence or type (`toBeDefined`, `toBeTruthy`) where the value
  matters;
- asserting only a status code when the response body is the behaviour;
- asserting that a mock was called, instead of what it was called with or what the
  caller got back;
- an expected value computed by the same code that is under test;
- an assertion removed or loosened in the diff without a reason visible in it.
