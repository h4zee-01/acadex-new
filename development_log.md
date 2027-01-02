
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
## 2026-12-29 — Demo auto-archive and bulk account actions

- Files affected: `admin-dashboard.js`, `development_log.md`.
- Added configurable demo delays (default: 90 days after graduation for students, 30 days after resignation for teachers), per-account exit-date scheduling, and automatic archive checks while the admin dashboard is open.
- Added account-row selection plus bulk archive and bulk permanent delete actions for the current account type.
- Bulk deletion uses one confirmation and cleans the same local references as single deletion. Archive preserves prior active state and related data.
- Remaining issues: demo rules and actions use local browser storage and do not archive/delete backend authentication users. Backend wiring must map these fields and operations to Claude's API.
## 2026-12-29 — Bulk auto-archive and clearer delay labels

- Files affected: `admin-dashboard.js`, `development_log.md`.
- Added an Auto archive selected action beside bulk Archive/Delete. It applies a shared graduation or resignation date to selected accounts in the current tab.
- Updated delay labels to say days after graduation and days after resignation.
- Remaining issues: this remains demo behavior in local browser storage until backend account endpoints are available.
## 2026-12-29 — Account search, surname sorting, filters, pagination, and export

- Files affected: `admin-dashboard.js`, `development_log.md`.
- Account rows display Last Name, First Name and sort by surname by default; explicit `firstName`/`lastName` fields are honored when available. Legacy `name` values are split as the first word and remaining words without changing the stored value.
- Added a last-name initial filter, full-name/ID search, last-name ascending/descending and newest/oldest sorting, plus 25/50/100-row pagination.
- Replaced bulk delete with selected-account CSV export while preserving individual confirmed deletion and bulk archive/auto-archive.
- New local accounts and CSV imports store `createdAt` for newest/oldest ordering; older seed records fall back to numeric ID order because they have no creation timestamp.
- Remaining issues: frontend uses legacy name parsing and demo data only; backend records with separate fields and timestamps will be used when the API is connected.
# Current Development Handoff (2026-12-29)

## Current Progress

- Admin Dashboard Accounts improvements requested most recently are implemented in the frontend demo and are ready for user review.
- No Teacher Dashboard work from the remaining requirements has been started in this pass. Continue with Teacher Dashboard only after the user approves the Admin Accounts work.
- Claude is handling backend development. Current account features still use local browser data and need later API/auth integration.

## Completed Work

### Project-wide and dashboard UI

- Moved the burger menu to the requested position.
- Removed the custom background image upload option and clear any previously saved custom background image.
- Added 10 MB document and 5 MB image upload limits.
- Changed dashboard tabs to open and close through manual clicks and applied the behavior across student, teacher, and admin dashboards.
- Added shared Show more / Show less behavior. Student My Courses and Teacher My Sections show four rows initially; Admin Needs Attention shows two. Student and teacher panel sizing was kept at its previous natural height.

### Admin Dashboard

- Prioritized Needs Attention items, with schedule conflicts and unstaffed/sectionless account issues before routine warnings.
- Event lists show concise summaries; selecting an event opens the existing full event editor, including type, dates, term, and note.
- Added student and teacher CSV import using the current local record fields. Import validates required headers, duplicate IDs, and student section IDs; local storage failure rolls back added rows.
- Added account archive/restore and individually confirmed permanent deletion. Student deletion removes local grade-map rows. Teacher deletion removes assignment, adviser, and proctor references.
- Added demo auto-archive scheduling. Defaults are 90 days after graduation for students and 30 days after resignation for teachers. Delays are configurable; one account or selected accounts can be scheduled by exit date.
- Added selection checkboxes and bulk archive, auto-archive, and selected-account CSV export. Permanent deletion remains an individual action requiring confirmation.
- Added account search across name fields and IDs, last-name initial filtering, last-name A-Z/Z-A sorting, newest/oldest sorting, and pagination (25/50/100 rows). Existing section and status filters remain available.
- Account names display as Last Name, First Name. Explicit `firstName`/`lastName` fields are used when present. Legacy `name` strings are interpreted as first word = first name and remaining words = last name; stored legacy values are not rewritten.

### Existing Teacher Dashboard groundwork

- Assignment creation already supports file upload and on-site content modes.
- Multiple-choice scoring has a suggested-score helper and a manual "Use suggested" grading control. This is not yet the requested automatic grading workflow.

## Remaining Tasks

### Admin Dashboard

- Connect CSV import, archive/restore, auto-archive, deletion, and export to the backend account API and authentication provider once Claude's interface is available.
- Confirm backend retention/cascade rules before implementing permanent deletion against real accounts.
- Current records use one full `name` field in the demo arrays. Legacy surname parsing is heuristic. Prefer backend `firstName`/`lastName` fields when provided.
- Existing seed accounts have no creation timestamps. New local and imported accounts receive `createdAt`; newest/oldest sorting falls back to the numeric ID suffix for older seed records.
- Card-based account rows were only a consideration; no redesign was made.
- Manually verify Accounts workflows in the browser, including CSV import/export, pagination combined with filters, archive/restore, auto-archive dates and delays, and single/bulk actions.

### Teacher Dashboard

- Reuse answer configuration across multiple-choice questions.
- Add enable/disable answer shuffling.
- Fix assignment textbox overlap.
- Combine assignment file upload and on-site content creation into a clear workflow while preserving the existing modes.
- Reject past assignment deadlines with an appropriate message.
- Remove suggested scores from the grading interface.
- Automatically grade multiple-choice questions using configured correct answers while preserving manual grading for essay/subjective questions and mixed assessments.

## Development Guidelines and Decisions

- Treat the current repository as source of truth. Inspect the development log and relevant code before each task.
- Work one dashboard section at a time, starting with Admin, and wait for user approval before moving to another section.
- Preserve Acadex's layout, colors, styling, existing components, Iconify integration, and completed features. Make only scoped changes; do not redesign without a specific request.
- Keep code clean and consistent with existing naming and structure. Add a concise purpose comment for every newly added function.
- Focus on frontend work. Claude owns backend development. Do not change database schemas, API configuration, or authentication behavior independently; coordinate when backend wiring is needed.
- Append dated development log entries. Never replace earlier history. If giving suggestions without edits, provide a log entry separately.
- For legacy names, the user approved parsing the first word as first name and all remaining words as last name. Preserve the stored full-name value; use separate name fields if the backend supplies them.
- Default demo auto-archive delays are 90 days after student graduation and 30 days after teacher resignation; both are configurable on Accounts.
- Bulk permanent deletion is intentionally absent. Keep deletion as an individual confirmed action; bulk archive and export are available.

## Modified Files

- Current uncommitted working tree: `admin-dashboard.js` (Admin Accounts and Needs Attention frontend behavior) and `development_log.md` (history and handoff).
- Earlier project changes also touched `common.js` (shared dashboard behavior and upload limits), `common.css` (dashboard positioning and scoped admin panel sizing), `student-dashboard.js` (student demo data), and `teacher-dashboard.js` (shared side-list wiring and existing teacher features). Iconify implementation is in `icon.js`; preserve it and do not reintroduce emoji icon assets.

## Testing Status and Known Issues

- `node --check admin-dashboard.js` passed after the latest Accounts changes.
- `git diff --check` passed after the latest Accounts changes.
- Earlier syntax checks passed for `common.js` and `teacher-dashboard.js` after Node.js became available. Historical entries above that say Node.js was unavailable describe the earlier environment and are superseded.
- No automated test suite or end-to-end browser verification has been run for the current Accounts workflows. Manual testing remains pending.
- Archive, delete, import, export, and auto-archive currently operate on local browser storage only; they do not provision, archive, or delete backend authentication accounts.
## 2026-12-29 — Teacher Dashboard frontend implementation (latest update)

This entry supersedes the earlier handoff statement that Teacher Dashboard work had not started. Teacher frontend work is now implemented and ready for review; continue to wait for the user's approval before moving to another section.

- Files affected: `teacher-dashboard.js`, `common.css`, `development_log.md`.
- Multiple-choice questions can copy the options and correct-answer selection from another multiple-choice question in the same assignment. The target question text and points stay independent.
- Added a per-assignment checkbox to save the `shuffleAnswers` preference in the existing local assignment record. Existing records default to off.
- Assignment creation now keeps file upload and website-built questions available in the same editor. Teachers may include either or both; saved records use the existing `file` and `qs` fields and a `mixed` mode label when both are present. Assignment details and teacher lists display both parts.
- Assignment deadlines earlier than the browser's current local date are rejected with a clear message. The date input also marks today as its minimum.
- Scoped the assignment editor body for flex scrolling and gave the instruction textarea a fixed minimum size so it stays within the modal instead of overlapping adjacent controls.
- Removed the suggested-score control. Multiple-choice-only online assignments now calculate grades from the configured answer key automatically. For mixed quizzes, MC points are automatic and the teacher enters only the points for subjective questions; file-only work remains fully manual. Total scores and manual points are saved in the existing local grading records.
- Updated the shared upload control initialization to support the combined assignment editor while retaining the existing lesson upload behavior.
- Backend remains untouched. The teacher and student demo assignment stores are separate, so the saved `shuffleAnswers` setting is not yet consumed by a student quiz-rendering flow. Wire it into the shared assignment delivery/submission interface when that interface is available; do not treat the checkbox alone as end-to-end answer shuffling.
- Testing: `node --check teacher-dashboard.js` passed. `git diff --check` passed. No browser/end-to-end test has been run.
- Manual review steps: create and edit an online quiz, copy choices between MC questions, toggle shuffle and reopen to confirm it persists, combine a file with online questions, verify a past date is rejected and today/future dates save, grade MC-only work and confirm it is automatic, then grade a mixed MC/essay submission and confirm only essay points are manual. Also check assignment modal layout at desktop and narrow viewport widths.
- Current working tree includes earlier uncommitted Admin Dashboard changes in `admin-dashboard.js`; this Teacher work does not alter them. `common.css` contains only the scoped assignment modal sizing rule from this update.

## 2026-12-29 — Teacher answer reuse and shuffle follow-up

- Files affected: `teacher-dashboard.js`, `development_log.md`.
- Fixed the multiple-choice reuse selector change handler so selecting a source question actually runs reliably.
- Copying now requires a completed source MC question, copies only non-empty choices and the selected correct answer, and marks the target as using that copied configuration. The copied question no longer shows duplicate option/radio inputs or asks the teacher to configure the answer again. Teachers can switch back to the target's own editable choices. Deleting/reordering questions keeps the copied-source label valid; copied choices remain as a snapshot.
- Enabled shuffle now produces a stable shuffled option order in the assignment details preview while preserving the saved answer key and showing the correct-answer marker beside its shuffled choice.
- Shuffle still does not alter the separate student dashboard's static sample assignments. Actual student delivery and submission mapping remain pending until teacher and student assignments use a shared frontend/backend data interface.
- Testing: `node --check teacher-dashboard.js` and `git diff --check` passed. Browser interaction testing is still pending.

## 2026-12-29 — Clarified MC option reuse behavior

This update supersedes the previous follow-up's description that copied questions reuse the source correct answer.

- Files affected: `teacher-dashboard.js`, `development_log.md`.
- Per the user's clarification, the reuse control now copies only filled option text. The target keeps all option rows editable and requires the teacher to select its own correct answer. Copying resets the target's correct selection, and saving an MC question requires a selected correct option.
- New MC questions start without a preselected correct option. Deleting an option clears or adjusts that question's selected index safely.
- Enabled shuffle continues to reorder options in the assignment details preview and keeps the correct marker associated with the original option. The separate student demo still does not consume teacher-created assignments.
- Testing: `node --check teacher-dashboard.js` and `git diff --check` passed. Browser interaction testing remains pending.

## 2026-12-30 — Fixed dashboard side-list expansion and mobile account actions

- Files affected by this update: `common.js`, `teacher-dashboard.js`, `admin-dashboard.js`, `development_log.md`.
- Student My Courses and Teacher My Sections lists now keep a 440px maximum scroll viewport. Show more expands the contents inside the list, preserving the panel's initial height and four-item layout.
- Removed Archive, Auto archive, and Delete controls from each account row. Selecting account checkboxes shows a wrapping action bar above the table with Archive selected, Auto archive selected, Restore selected (when archived accounts are selected), Delete selected, and Export selected. The toolbar wraps at narrow widths.
- Added bulk restore so moving row actions does not remove account recovery. Delete selected still presents a confirmation describing the selected account count and local related-data handling.
- This latest request supersedes the earlier handoff note that bulk permanent deletion was intentionally absent. Bulk deletion is now exposed in the Accounts selection toolbar, with confirmation.
- `student-dashboard.js` already contained the user's sample-array edit and was not modified as part of this update.
- Testing: `node --check common.js`, `node --check teacher-dashboard.js`, `node --check admin-dashboard.js`, and `git diff --check` passed. Manual browser testing at narrow screen widths remains pending.

## 2026-12-30 — Removed temporary student course sample marker

- Files affected: `student-dashboard.js`, `development_log.md`.
- Inspected the current sample course array. The duplicate temporary course object was already absent; removed its leftover `//added a sample value here` marker so the array contains only the original four courses.
- Kept the 440px side-list scroll viewport so later real courses reveal Show more without increasing the panel height.
- Testing: `node --check student-dashboard.js` and `git diff --check` passed.

## 2026-12-29 — Claude (chat only: Claude cannot edit project files; all code below was given in chat and applied by Bry)

Status notes: "confirmed" = Bry said it works. Everything else = no confirmation seen, please verify against the code.

### Changes provided in chat
1. Upload size limits — CONFIRMED by Bry
   - common.js: MAX_FILE_MB = 10, MAX_IMG_MB = 5, tooBig(); check added in openCrop()
   - teacher-dashboard.js: check added in readFile()
2. Burger menu moved to the top-right corner — Bry: works
   - common.css: .top gap, .top .left display:contents, .right/.burger order, #menu anchored right, #notif/#inbox right:72px, .pvtop .burger
3. Homepage left tab open/close (foldLeft in common.js + .hside.fold rules in common.css) — applied, then REJECTED by Bry
   - Bry removed the foldLeft code from common.js. The ".hside.fold" CSS block in common.css may still exist (harmless, safe to delete).
4. Customize: free color pickers hidden (common.css `.opt:has(#c-bg), ...`), saved custom colors cleared on load (common.js). Only themes, dark mode, font style remain.
5. Customize: background image option hidden (common.css `.opt:has(#c-img)`), saved background cleared on load (common.js).
6. Profile pages: "Remove photo" button (common.js removePic / addRmPic + MutationObserver on #view).
7. Homepage polish, all dashboards (common.css): smaller greeting card, announcement lists taller (210px), side tabs swapped (courses/sections/needs-attention left, calendar right; phones: announcements, left tab, calendar).
8. Teacher dashboard: single "Upload a file" button for assignments and lessons (teacher-dashboard.js patch block removes the duplicate "Choose file" button on load).
9. icons.js (emoji → Lucide icons): v1 given in chat; Bry fixed it himself. Current implementation unknown.

Files touched by these chat suggestions: common.js, common.css, teacher-dashboard.js, icons.js, HTML script tags.

### Not done / pending
- Admin Needs Attention "Show more" (NOT delivered, handed to Codex). Spec: admin dashboard only, other dashboards keep the old design. Show the 3 most important items first, button "Show more (n)" / "Show less". Priority: schedule conflicts, absent teachers, subjects without a teacher, students without a section, sections without an adviser, teachers over the section limit, teachers without sections, vacant class slots.
- Panelist item #4 (move the right-side panel to the left): undecided, no change. Bry is reconsidering.
- Panelist item #6 (remove decorative subject/section icons): postponed.
- Remaining panelist list for Codex: Admin (event details on click, card layout, archive vs permanent delete of accounts, bulk registration, information hierarchy); Teacher (multiple-choice settings copy/shuffle, assignment textbox overlap, upload + edit in the same assignment, deadline validation, remove suggested scores, auto-grade multiple choice, manual grading).

### Issues discovered / to fix before real data
- Login dev bypass is still ON (login-page.js and the guard in common.js). Must be turned back on.
- common.js renders announcement title and text without HTML escaping (aList / openA). Needs escaping before real users post.
- The student side still uses sample subjects and tasks. Students cannot yet see teacher assignments and lessons, and there is no student submission flow.
- All data lives in browser localStorage (acadex_db, acadex_session, acadex_theme, acadex_pic, acadex_settings, acadex_ann_teacher, acadex_ann_admin, acadex_t_data, acadex_t_grades). The backend will replace it.

## 2026-12-30 — Supabase connection added (backend, by Claude)
- Files affected: `supabase-config.js` (new), `index.html` (script tags).
- Added the Supabase client (`sb`) with the project URL and anon key. Backend wiring will replace data.js/localStorage page by page, starting with login.
- Frontend (Codex): do not edit supabase-config.js, auth, or login logic; keep UI changes separate.

## 2026-12-30 — Added login email fields to Admin account forms

- Files affected: `admin-dashboard.js`, `development_log.md`.
- Added an Email address field to New/Edit Student, separate from the existing school Student ID. Student email is loaded into the edit form and saved as its own `email` property in the local account record.
- Kept the existing Teacher ID separate and relabeled the existing teacher email field as Email address. Teacher email continues to load/save through its existing `email` property.
- Both forms use email input types and the existing optional-email format validation convention. No password field, Supabase authentication, account provisioning, or Supabase configuration changes were made.
- Testing: `node --check admin-dashboard.js` and `git diff --check` passed. Manual browser form testing remains pending.

## 2026-12-30 — Database schema and tester accounts (backend, by Claude)
- Files affected: none in the repo (changes were made in Supabase SQL only).
- Created tables with row-level security: `terms`, `profiles` (shared by all roles, linked to `auth.users`), `student_details`, `teacher_details`, `sections`, `section_subjects`, `teaching_assignments`, `audit_log`. Helper functions: `my_role()`, `teaches_section()`, `teaches_student()`, `my_first_term_order()`.
- Seeded sample school data matching data.js (3 terms, 5 sections, 30 subjects) and 25 tester accounts flagged `is_demo`: `admin01`, `teacher01`–`teacher04`, `student01`–`student20`. Login ID becomes `<id>@acadex.local`. The shared sample password is given to testers privately and must never be written in the repo.
- Rules: the browser cannot edit `profiles` or roles; account creation, archive and delete will go through admin-only Edge Functions. Roles always come from the `profiles` table, never from user_metadata. Public sign-up is disabled.
- Remaining: tables for schedules, events, assignments, lessons, submissions, grades, announcements; Edge Functions; migrating each dashboard from data.js/localStorage to Supabase.
- Frontend (Codex): do not change the schema, auth or RLS. Use the global `sb` client only when asked. Tester IDs (student01, teacher01…) are not the demo IDs in data.js (2025-00123, T-2025-014), so the dashboards still show demo data until each page is migrated.

## 2026-12-30 — Supabase login wired (backend, by Claude)
- Files affected: `login-page.js` (rewritten), `common.js` (top guard + logout), `index.html` (demo accounts box removed).
- Login uses Supabase Auth (ID → id@acadex.local, or email). Real role comes from `profiles`; DEV BYPASS removed. Guard verifies the Supabase session + role before showing a dashboard.
- Dashboards still read demo data from data.js; migration is page by page.
- Frontend (Codex): do not edit the login or guard code; keep UI changes separate.

## 2026-12-30 — Table permissions (grants) fix (backend, by Claude)
- Files affected: none in the repo (Supabase SQL only).
- Problem: after SQL A recreated the tables, the API roles had no table permissions, so the browser got 403 on `profiles`.
- Fix: granted usage/select/insert/update/delete on public tables to `authenticated` (RLS still decides the rows), full access to `service_role`, nothing to `anon`; revoked insert/update/delete on `profiles` for `authenticated`; set default privileges for future tables.
- Rule: every new table needs RLS enabled plus explicit policies; the grants are already covered by the default privileges.
- Frontend (Codex): nothing to change.

## 2026-12-30 — Schedules, events and announcements tables (backend, by Claude)
- Files affected: none in the repo (Supabase SQL only).
- Created `periods`, `rooms`, `class_schedule`, `exam_schedule`, `events`, `announcements` (with RLS); added `ico` to `sections`. Seeded periods, 26 rooms, 11 events and a sample class schedule.
- Students see only their own section's schedule and only events of terms they may see; teachers/admin see all. Admin writes everything; teachers manage only their own 'teacher' announcements.
- `exam_schedule` is empty until the admin Schedules page is connected.
- Frontend (Codex): no changes yet. These pages still read data.js until migrated.

## 2026-12-31 — Assignments, lessons, submissions, grades (backend, by Claude)
- Files affected: none in the repo (Supabase SQL only).
- Created `assignments`, `questions`, `question_options`, `answer_keys` (teacher/admin only), `lessons`, `submissions`, `answers`, `grades` with RLS; the current term is set automatically by a trigger.
- Server-side functions: `submit_online` (deadline + section checks, auto-grades multiple choice), `submit_file`, `my_term_average` (hidden until the term's grades are released). Students cannot write to submissions or grades directly.
- Seeded sample ITMAWD • Programming 6 assignments and one lesson.
- Not done yet: Storage bucket and limits (10 MB files / 5 MB images), migrating dashboards off data.js/localStorage, Edge Functions for admin account management.
- Frontend (Codex): no changes yet. When pages are migrated, answers must be sent as `[{q, choice}|{q, txt}]` to `sb.rpc('submit_online', ...)`.

## 2026-12-31 — Function permissions fix (backend, by Claude)
- Files affected: none in the repo (Supabase SQL only).
- Problem: SQL D revoked EXECUTE on helper functions (`my_role()` etc.) from PUBLIC/anon, which was the only grant they had, so RLS policies failed with "permission denied for function" and login broke.
- Fix: explicit EXECUTE grants to `authenticated` for the helper and student-submission functions. `anon` still has none; `assert_can_submit` is internal only.
- Rule: every new function must get an explicit `grant execute ... to authenticated` if it is used by RLS policies or called from the browser.
- Frontend (Codex): nothing to change.

## 2026-12-31 — File storage (backend, by Claude)
- Files affected: none in the repo (Supabase SQL only).
- Created Storage buckets: `course-files`, `submissions`, `avatars` (private, signed links) and `announcements` (public). Limits: 10 MB documents / 5 MB images, with allowed file types.
- Storage rules: subject teacher/admin manage course files, section students read; students upload only to `<own id>/<assignment id>/`, for file assignments, before the deadline; photos only in the owner's folder; announcement images by admin or the teacher's own folder.
- `submit_file` now requires the path `<student id>/<assignment id>/<file>`. Deleting DB rows does not delete files; remove them through the Storage API.
- Frontend (Codex): nothing to change yet. File upload code will be added when pages are migrated.

## 2026-12-31 — File storage (backend, by Claude)
- Files affected: none in the repo (Supabase SQL only).
- Created Storage buckets: `course-files`, `submissions`, `avatars` (private, signed links) and `announcements` (public). Limits: 10 MB documents / 5 MB images, with allowed file types.
- Storage rules: subject teacher/admin manage course files, section students read; students upload only to `<own id>/<assignment id>/`, for file assignments, before the deadline; photos only in the owner's folder; announcement images by admin or the teacher's own folder.
- `submit_file` now requires the path `<student id>/<assignment id>/<file>`. Deleting DB rows does not delete files; remove them through the Storage API.
- Frontend (Codex): nothing to change yet. File upload code will be added when pages are migrated.

## 2026-12-31 — Sample content (backend, by Claude)
- Files affected: none in the repo (Supabase SQL only).
- Added fictional sample data: 9 quizzes (auto-graded multiple choice with hidden keys), 5 link lessons, English assignments per section (past-term graded work, a graded December activity, one open assignment), 5 announcements, and an exam schedule (3 days x 3 periods, no proctor double-booked).
- Past terms 25-1 and 25-2 are released, so students see term averages; term 26-1 average stays hidden until released.
- Open assignments are due a few days after seeding; run the saved "refresh demo deadlines" query before each test session.
- Optional: realistic fictional names for testers via an update query; login IDs unchanged.
- Frontend (Codex): no changes. Sample data only; no real student data.

## 2026-12-31 — Student dashboard migration started (backend, by Claude)
- Plan: Stage A (profile, subjects, assignments, lessons, quiz + file submission, announcements), Stage B (schedules, calendar), Stage C (grades, teacher availability). New file `student-data.js` will load data from Supabase; `student-dashboard.js` data parts will be swapped in place.
- Frontend (Codex): please do not edit `student-dashboard.js`, `common.js` or `data.js` until Stage A is logged as finished. UI work on the Teacher/Admin pages and CSS is fine.

## 2027-01-01 — Student dashboard connected to Supabase (backend, by Claude)
- Files affected: `student-data.js` (new), `student-actions.js` (new), `student-dashboard.js`, `student-dashboard.html`. `common.js`, `data.js` unchanged.
- `student-data.js` loads profile, subjects, assignments, lessons, submissions, grades, announcements, schedules, exams, events and terms from Supabase and fills the same globals the UI already used (`DB`, `student`, `subjects`, `announcements`), then starts `student-dashboard.js` and `student-actions.js`. Database text is HTML-escaped on load.
- Quiz taking (server auto-grades multiple choice; short answers pending review; one attempt) and file hand-in (browser checks 10 MB / allowed types, Storage and `submit_file` re-check on the server, deadline enforced server-side).
- SQL G: schedules readable by all logged-in users; `submit_online` now rejects a second attempt.
- Frontend (Codex): `student-dashboard.js` data sections are now backend-driven; UI/CSS/layout edits are fine, but do not change `SD`, `loadStudentData`, or the submit/quiz functions. Teacher and Admin dashboards are still on demo data.

## 2027-01-02 — Teacher dashboard migration started (backend, by Claude)
- Plan: load the teacher's real sections, subjects, rosters, assignments/quizzes, submissions and grades from Supabase; create/edit assignments and quizzes; grade submissions. New file `teacher-data.js` (same approach as `student-data.js`).
- Frontend (Codex): please do not edit `teacher-dashboard.js` until this is logged as finished. Student and Admin pages are unaffected.