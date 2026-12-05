# Skills (UI)

Правила даних, API, імпорту та промпту: `../../server/specs/skills.md`.

Дизайн: `screen_skills.jsx` і `screen_agents.jsx` (лише референс, у репо не копіюється). Для прев'ю імпорту та блоку skills у trace дизайну немає: за аналогією з наявними екранами.

## Навігація

Пункт **Skills** у sidebar, shortcut `g s`. Роути `/skills` та `/skills/:id`.

## Сторінка Skills

Макет як у редакторі агента: список ліворуч, вкладки праворуч.

**Список:**

- картка: назва, опис, тип, джерело, перемикач `enabled`;
- бейдж **needs vetting** на імпортованому вимкненому skill; перемикач на такій картці заблокований з підказкою «Open and review before enabling», увімкнути можна лише всередині skill, на вкладці Config. Факт увімкнення не зберігається, тому імпортований skill, який увімкнули й знову вимкнули, теж заблокований;
- локальний фільтр;
- **Add Skill** → «Import from file» / «Create from scratch»;
- стани loading, empty, error.

**Вкладки** (стан у `?tab=`): лише Config і Preview.

| Вкладка | Вміст |
|---|---|
| Config | name, description, type, body (monospace), лічильник ≈токенів, `enabled`, Save, Delete з підтвердженням |
| Preview | body як Markdown, перемикач Rendered / Raw |

Підказка під полем Description:

> Write it as an instruction: when the reviewer applies this rule and what it must flag. E.g. «Flag every new branch that has no test asserting it.»

## Імпорт

Модальне вікно:

1. Вибір файлу `.md` або `.zip`; розмір перевіряється на клієнті.
2. Прев'ю: name, description, type можна редагувати; body **за замовчуванням Raw** (рендер ховає HTML-коментарі), є перемикач на Rendered; список проігнорованих файлів; warnings; попередження про чуже джерело.
3. **Save skill** створює вимкнений skill і відкриває його. **Cancel** нічого не пише.

Помилка розбору показується в модалці, вибір файлу можна повторити.

## Вкладка Skills в агенті

Вкладка поруч із Config (`?tab=skills`).

- Спершу прив'язані skills у порядку, нижче решта.
- Чекбокс = `enabled` прив'язки; перше ввімкнення додає skill у кінець; вимкнення не змінює позицію.
- Порядок: drag-and-drop, а з клавіатури ↑/↓.
- Зміни зберігаються одразу.
- Лічильник «N of M enabled», фільтр, бейдж типу.
- Глобально вимкнений skill позначений «disabled globally».
- Підказка: порядок = порядок блоків у промпті.

Картка агента показує кількість skills.

## Trace (drawer прогону → Prompt assembly)

Окремий блок **Skills**:

- у заголовку: `3 skills · ≈1,240 tokens`;
- у розгорнутому вигляді: список `name · vN · ≈tokens` у порядку, далі текст блоків;
- для map-reduce підпис `per call × N calls`;
- без активних skills блока немає;
- у старих трасах без нових полів блок виглядає як раніше.

## Рядки

`messages/en/skills.json`; рядки про імпорт з URL та community-пошук прибираються.
