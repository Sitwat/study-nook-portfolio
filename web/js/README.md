# Checklist data and progress

[syllabus.js](syllabus.js) groups revision items by subject, paper and topic. Each item pairs a stable ID with its display label. Keep the ID when changing the wording so saved progress and notes still match the item.

[app.js](app.js) counts individual items for the coverage report. A topic control updates all its children. Mark one child as **Needs review** and leave the other as **Not prepared** to see the parent display **Mixed progress**.

The [application tests](../../tests/app.test.mjs) exercise topic updates, subject isolation and saved notes. Run them from the repository root with `npm test`.
