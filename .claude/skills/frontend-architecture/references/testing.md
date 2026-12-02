# Test placement

Paths are relative to `client/src`. For how to write tests, see `react-testing-library`; for repo specific limits (`fireEvent`, `NextIntlClientProvider`), see `client/CLAUDE.md`.

| Under test | Location |
|---|---|
| Component | `<Name>/<Name>.test.tsx` |
| `lib` module | `lib/<topic>.test.ts` |
| Vendored UI primitive | beside it in `vendor/ui/` |
| Test setup, app-wide smoke test | `test/` |
| Real browser journey (client + API + DB) | `e2e/` at the repo root |

- Name the file after the file under test. Vitest only picks up `src/**/*.test.{ts,tsx}`.
- No `__tests__/` folders and no mirrored test tree.
- A test moves, renames and gets deleted together with its subject.
- Logic extracted into `lib/` gets its own test file. Local `helpers.ts` may be covered through the component's test; add `helpers.test.ts` beside it when the cases are many.
- `test/` is not a place for tests of a single component.
