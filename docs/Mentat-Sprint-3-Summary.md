# Mentat Sprint 3 Summary

Sprint 3 adds a private calendar and in-app reminders to Mentat. Nine of ten stories are done. Email reminders (MNT-061) remain blocked because no SMTP service or email API key is available; the user asked to leave that integration for later.

## Calendar

- MNT-055: Day, week, and month views with Previous, Next, and Today controls.
- MNT-056: Create, edit, and delete private events.
- MNT-057: Create 2–30 daily, weekly, or monthly occurrences. Editing or deleting one occurrence leaves the others unchanged.
- MNT-058: Tasks with due dates appear on their calendar day. Changing a task's due date moves it to the new day.
- MNT-062: Events display in the user's local time zone. Recurring events preserve local time across daylight saving changes.

## Reminders and notifications

- MNT-059: Schedule and cancel private reminders. A Supabase database job checks for due reminders every minute and dispatches each once.
- MNT-060: Due reminders appear as in-app notifications in Schedule. Users can mark them as read.
- MNT-063: Each account can turn future in-app notifications on or off. The preference is saved in Supabase.

## MAGI calendar command

- MNT-064: Type or speak a command such as `schedule event Team sync on 2027-01-10 at 09:30`. MAGI asks for date and time confirmation before saving the event.

## Pending

- MNT-061: Email delivery is not configured or tested. Completing it requires a sender service and a real opted-in inbox test. No email preference control is offered yet.

## How to check the app

Open https://mentat-web-kv11.onrender.com and log in. In Schedule, add an event and a repeating event, edit one repeat, and create a dated task. Schedule a reminder a few minutes ahead, stay in Schedule, and check that it appears once in Notifications. Mark it as read. Turn off in-app notifications before a second reminder fires to check the opt-out. In MAGI preview, enter the sample command above and confirm the date before saving.

## Verification

TypeScript and lint passed. Browser tests covered the calendar view, task due-date movement, and MAGI date confirmation. Date calculations were checked across spring and fall daylight saving changes. A transactional database test confirmed that a due reminder creates one notification and an opted-out reminder creates none. Supabase's scheduled job reported a successful run.
