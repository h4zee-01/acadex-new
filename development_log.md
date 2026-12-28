
## 2026-12-28 — Shared dashboard side-list expansion

- Files affected: `common.js`, `teacher-dashboard.js`, `admin-dashboard.js`, `development_log.md`.
- Added shared `compactListHTML` and `toggleCompactList` helpers in `common.js`. They render two rows by default and add Show more / Show less only when a list contains more than two rows.
- Wired the student My Courses list, teacher My Sections list, and admin Needs Attention list to the shared helper.
- Issues fixed: removed the admin-only expand/collapse implementation so all three side lists use the same behavior.
- Remaining issues: none known. Source and diff checks were completed. JavaScript syntax checks could not run because Node.js is not installed.

## 2026-12-28 — Admin Needs Attention compact display

- Files affected: `admin-dashboard.js`, `common.css`, `development_log.md`.
- Added an initial Show more / Show less interaction to Admin Needs Attention, showing two items before expansion.
- Set a desktop minimum height for the admin side panel to better align it with the calendar.
- Issues fixed: reduced the amount of attention information shown at once.
- Remaining issues: the admin-only interaction was later replaced by the shared helper above. The 440px desktop minimum height remains in `common.css`.
## 2026-12-28 — Scope side-panel height to admin

- Files affected: `common.css`, `development_log.md`.
- Scoped the 440px desktop minimum height to the admin Needs Attention panel using its `#needs-list` element.
- Issue fixed: student My Courses and teacher My Sections no longer inherit the admin panel height and show unnecessary empty space.
- Remaining issues: none known. The existing side-panel order and shared Show more behavior are unchanged.
## 2026-12-28 — Preserve student and teacher side-panel height

- Files affected: `common.js`, `teacher-dashboard.js`, `admin-dashboard.js`, `development_log.md`.
- Set the shared list default to four visible rows for student My Courses and teacher My Sections, and removed the 260px list cap from those panels so their collapsed height matches the previous layout.
- Kept admin Needs Attention at two visible rows by passing its own limit to the same helper.
- Issue fixed: student and teacher panels no longer shrink to two rows or constrain their list height; extra rows are available through Show more.
- Remaining issues: none known. JavaScript syntax checks remain unavailable because Node.js is not installed.
## 2026-12-28 — Admin attention priority review

- Files affected: `admin-dashboard.js`, `development_log.md`.
- Ordered Needs Attention items so schedule conflicts, unstaffed subjects, students without sections, and absent teachers appear ahead of routine staffing and vacancy warnings.
- Confirmed that event rows show a concise summary and clicking one opens the existing full event editor, which includes its dates, term, type, and note.
- Backend-dependent account archiving/deletion and bulk registration were left unchanged for coordination with backend work.
- Remaining issues: no admin UI changes made for archiving, permanent deletion, or bulk registration; these need backend behavior/contract alignment.
## 2026-12-28 — CSV bulk account import UI

- Files affected: `admin-dashboard.js`, `development_log.md`.
- Added an Import CSV action beside the selected Students/Teachers + New button in Accounts.
- Added CSV file selection or paste, quoted-value parsing, required-column checks, duplicate-ID checks, and student section-ID validation.
- Imported records use the current local shapes: students `{id, name, sec, active}`; teachers `{id, name, dept, email, absent, active}`. Storage failure rolls back the in-memory append.
- Remaining issues: this is frontend demo storage only; no authentication accounts are provisioned. Backend wiring should reuse the CSV mapping and validation with the backend account API once available.
## 2026-12-28 — Account archive and permanent delete actions

- Files affected: `admin-dashboard.js`, `development_log.md`.
- Added an Archived filter and Archive/Restore/Delete actions to student and teacher account rows.
- Archive preserves an account's prior active state and related records. Permanent student deletion removes that student's grade entries from the local teacher grade map. Permanent teacher deletion removes teacher assignments, adviser references, and proctor references.
- Deletion requires explicit confirmation; account and related data changes use the existing local demo storage.
- Remaining issues: these frontend actions do not delete or archive backend authentication users. They need to be connected to the backend account API when available.