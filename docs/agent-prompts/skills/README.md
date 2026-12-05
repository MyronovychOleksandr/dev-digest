# Skills for the Test Quality and API Contract reviewers

Source texts only. Nothing here is loaded automatically: the database is the
source of truth, and the agents and skills are created by hand in the studio.
Editing a file here changes nothing until you edit the skill in the studio too.

## Skills

| Agent | Skills, in this order | How to add |
|---|---|---|
| Test Quality Reviewer | `untested-branches`, `assertion-strength`, `test-isolation` | create from scratch |
| | `test-conventions` | **import** `test-conventions.md` |
| API Contract Reviewer | `breaking-contract-change`, `request-validation`, `dto-naming` | create from scratch |
| | `error-status-codes` | **import** the folder `error-status-codes/` as a `.zip` |

## 1. Create the skills (Skills page)

**From scratch:** *Add Skill → Create from scratch*. Copy `name`, `description` and
`type` from the file's frontmatter (the block between the `---` lines), and the
text after it into the body.

**Import `.md`:** *Add Skill → Import from file* → `test-conventions.md` → read the
preview → *Save skill*.

**Import `.zip`:** pack the folder first. From the repository root, in PowerShell:

```powershell
Compress-Archive -Path docs\agent-prompts\skills\error-status-codes `
  -DestinationPath $env:TEMP\error-status-codes.zip -Force
```

Import that file. The preview must list `list-status-codes.sh` under *Ignored
files*: only `SKILL.md` is read.

An imported skill is saved disabled. Open it, read the body, and switch it on in
the **Config** tab.

## 2. Create the agents (Agents page)

*Add Agent → Create from scratch*:

| Name | Description | System prompt |
|---|---|---|
| Test Quality Reviewer | Finds changes that can break without a test noticing. | [`../test-quality-reviewer.md`](../test-quality-reviewer.md) |
| API Contract Reviewer | Finds changes that break or confuse API clients. | [`../api-contract-reviewer.md`](../api-contract-reviewer.md) |

Provider and model: the seeded agents use `openrouter` /
`deepseek/deepseek-v4-flash` (needs `OPENROUTER_API_KEY`). See
[`../choosing-a-model.md`](../choosing-a-model.md).

## 3. Link the skills

Open the agent → **Skills** tab → tick its four skills in the order of the table
above. The order is the order of the blocks in the prompt.

## 4. Check the effect

Run the agent on a pull request, open the run trace → *Prompt assembly* →
**Skills**: it lists the four skills in order with their token counts. Untick one,
run again: it is gone and the token count is lower. Runs on a real key cost money.
