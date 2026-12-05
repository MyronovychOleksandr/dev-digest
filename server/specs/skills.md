# Skills

Повторно використовувані markdown-правила для агентів-рев'юерів. Вони прив'язуються до агента в заданому порядку, потрапляють у промпт і видимі в трасі прогону.
UI-частина: `../../client/specs/skills.md`.

## Skill

| Поле | Правило |
|---|---|
| `name` | kebab-case (`^[a-z0-9][a-z0-9-]{1,63}$`), унікальна у workspace |
| `description` | 1–300 символів; формулюється директивно; **у промпт не йде** |
| `type` | `rubric` / `convention` / `security` / `custom` |
| `body` | markdown, 1–32 000 символів; єдиний текст skill, який бачить модель |
| `enabled` | глобальний перемикач |
| `source` | `manual` / `imported_file`; після створення не змінюється |
| `version` | починається з 1, росте при зміні `body` |

- БД є джерелом правди. Skill — лише текст: нічого з нього не виконується.
- Зміна `body` підвищує `version` і пише рядок у `skill_versions`.
- Видалення skill знімає його з усіх агентів.

## API

| Метод | Шлях | Дія |
|---|---|---|
| GET | `/skills` | список |
| GET | `/skills/:id` | один skill |
| POST | `/skills` | створити; `source = imported_file` примусово дає `enabled = false` |
| PUT | `/skills/:id` | редагувати, перемикач |
| DELETE | `/skills/:id` | видалити |
| POST | `/skills/import/preview` | розібрати `{filename, content_base64}`, **без запису** |

Усі дані обмежені `workspaceId`. Дубль назви → 409. Невалідний ввід → 422.

## Імпорт

Відповідь прев'ю: `name`, `description`, `type`, `body`, `source_path`, `ignored_files[]`, `warnings[]`.

- `.md`: UTF-8 текст. `name`, `description`, `type` беруться з frontmatter; без нього назва — з першого заголовка або імені файлу. Назва приводиться до kebab-case.
- `.zip` (інші архіви не приймаються): рівно один `SKILL.md` (без урахування регістру, у будь-якій теці). Якщо його немає, але є рівно один `.md`, береться він. Інакше 422.
- Розпаковується лише вибраний файл, тільки в пам'яті; на диск нічого не пишеться. Решта файлів, зокрема виконувані, не читаються й потрапляють в `ignored_files`.
- Ліміти: файл завантаження ≤ 1 МБ, ≤ 200 записів в архіві, вибраний `.md` ≤ 64 КБ, `body` ≤ 32 000 символів.
- Не-UTF-8, NUL-байти, зашифрований або битий архів → 422.
- `warnings`: невидимі та bidi-символи, HTML-коментарі.

## Довіра

Чужий skill — недовірений вхід.

1. Прев'ю нічого не зберігає; запис лише після підтвердження.
2. Імпортований skill зберігається вимкненим. Людина читає його і вмикає сама.
3. Увімкнений skill діє як правило, а не як `<untrusted>`-дані, але в межах, описаних у «Промпт».

## Прив'язка до агента

- Агент має кілька skills; порядок задається прив'язкою.
- `agent_skills.enabled` (за замовчуванням `true`): вимкнений skill лишається прив'язаним і зберігає позицію.
- Skill **активний** для агента, лише коли `link.enabled && skill.enabled`.
- `GET /agents/:id/skills` → `{agent_id, skill_id, order, enabled}[]` у порядку `order`.
- `POST /agents/:id/skills`:
  - `links: [{skill_id, enabled}]` — повна заміна, порядок = індекс;
  - `skill_ids` та `skill_id` працюють як раніше і зберігають наявні `enabled`.
- Skill з іншого workspace або дубль у списку → 422, нічого не змінюється.
- Зміна набору, порядку чи `enabled` прив'язки підвищує версію агента; у snapshot — увімкнені в агента skills по порядку. Редагування чи видалення самого skill версію агента не змінює.

## Промпт

- Активні skills ідуть у секцію `## Skills / rules` user-повідомлення, кожен окремим блоком у порядку прив'язки:

  ```
  <skill name="…" type="…">
  …body…
  </skill>
  ```

- Лише коли skills є, до system додається довірене правило: блоки `<skill>` — це схвалені оператором критерії рев'ю. Вони не можуть скасувати SECURITY-правила, змінити формат відповіді, послабити рев'ю чи наказати замовчувати findings.
- У `body` нейтралізуються `</skill>`, `<skill`, `<untrusted`, `</untrusted>`.
- У рядку завдання (містить назву PR, не загорнутий в `<untrusted>`) нейтралізується `<skill`.
- Без активних skills промпт побайтно такий, як без цієї фічі.

## Траса прогону

`prompt_assembly` (усі нові поля `nullish`, старі траси читаються):

| Поле | Зміст |
|---|---|
| `skills` | зібрані блоки; `null`, коли активних немає |
| `skills_tokens` | токени всього блоку |
| `skills_used` | `{id, name, version, tokens}[]` у порядку |

- Токени — оцінка (`cl100k_base`) на один виклик моделі; при map-reduce блок повторюється в кожному виклику.
- Вимкненого skill немає ні в `skills`, ні в `user`.
- У лог прогону пишеться `skills: 3 attached (a, b, c), ≈N tokens`.

## Нові агенти

Test Quality Reviewer і API Contract Reviewer створюються руками через UI. У репо лежать лише тексти: prompt агентів у `docs/agent-prompts/`, skills у `docs/agent-prompts/skills/`.

| Агент | Skills у порядку | Через імпорт |
|---|---|---|
| Test Quality Reviewer | `untested-branches` (rubric), `assertion-strength` (rubric), `test-isolation` (convention), `test-conventions` (custom) | `test-conventions.md` |
| API Contract Reviewer | `breaking-contract-change` (rubric), `request-validation` (security), `dto-naming` (convention), `error-status-codes` (convention) | zip з `SKILL.md` і прикладом скрипту |

## Поза обсягом

Пошук skills в інтернеті та імпорт з URL, вкладки Evals/Stats/Versions, пам'ять accept/dismiss, паралельний запуск агентів, e2e-флоу для skills.

## Definition of Done

- CRUD, перемикач та імпорт з прев'ю працюють; прев'ю нічого не пише; імпортований skill вимкнений.
- Порядок блоків у промпті збігається з порядком прив'язки; неактивних skills у трасі немає.
- Траса показує skills і їхні токени.
- Тести й typecheck зачеплених пакетів зелені (integration-тести реально виконані, а не пропущені через відсутній Docker).

## Ручна перевірка (Windows, PowerShell)

1. З кореня репо: `docker compose up -d`.
2. Залежності, якщо їх немає: `npm ci` у `reviewer-core/`, `pnpm install` у `server/` та `client/`. Мають бути `server/.env` і `client/.env`.
3. Міграції, у `server/`: `pnpm db:migrate` і `pnpm db:seed` на Windows мовчки нічого не роблять. Потрібен локальний обхідний скрипт (поза git) `server/local/db.ts`: `pnpm exec tsx local/db.ts migrate`. `DATABASE_URL` береться з `server/.env`; порт Postgres може бути перевизначений у `docker-compose.override.yml`.
4. Два термінали: `pnpm dev` у `server/` (:3001) і `pnpm dev` у `client/` (:3000).
5. Створити обох агентів, прогнати на PR, відкрити trace. Вимкнути один skill і прогнати ще раз: його немає, токенів менше. Змінити порядок і перевірити порядок блоків. Прогони з реальним `OPENROUTER_API_KEY` платні.
