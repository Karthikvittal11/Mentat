# Epic 2 review guide

| Ticket | Where to look | What to try |
| --- | --- | --- |
| MNT-011 | app/icon.svg and app/style.css | Check the violet brand mark, Geist text, Instrument Serif display type and shared theme colors. |
| MNT-012 | app/page.tsx | Open the tour, follow it to the workspace and expand a question. |
| MNT-013 | app/components/ui.tsx and auth.tsx | Check buttons, accessible dialogs, account forms and progress feedback. |
| MNT-014 | app/components/workspace.tsx | Collapse the sidebar, press Ctrl + K or ⌘ + K and find a task. |
| MNT-015 | app/layout.tsx and components/ui.tsx | Switch between light, dark and system appearance. Confirm the choice survives reload. |
| MNT-016 | app/workspace.css | Test a narrow viewport and navigate the workspace using the menu. |

Use /demo for sample data and /dashboard for the signed-in workspace. The demo covers task categories, priorities, due dates, combined filters and Today statistics. Signed-in users can edit their display name from the sidebar or workspace menu.

## Component provenance

21st.dev lists both [Blur Fade](https://21st.dev/@dillionverma/components/blur-fade) and [Animated Circular Progress Bar](https://21st.dev/@dillionverma/components/animated-circular-progress-bar) by Dillion Verma. Direct downloads from 21st.dev require authentication. We adapted the author's public Magic UI registry versions of [Blur Fade](https://magicui.design/r/blur-fade.json) and [Animated Circular Progress Bar](https://magicui.design/r/animated-circular-progress-bar.json). We simplified the variants, respected reduced motion, and added progress semantics. See [Magic UI license](MAGIC-UI-LICENSE.md).

The button follows the [shadcn/ui registry](https://ui.shadcn.com/r/styles/new-york-v4/button.json), using Radix Slot with Mentat styles. See [shadcn license](SHADCN-LICENSE.md). Radix Dialog handles focus trapping. The mountain background was generated for Mentat. Fonts and images are served locally.

## Browser checks

With the app running, start another terminal in web and run the following commands.

```sh
npx playwright install chromium
npm test
```

Set CHROMIUM_PATH to use an existing Chromium executable. Set PLAYWRIGHT_BASE_URL to target a different local port. The suite covers navigation, guest interactions, appearance persistence, task priorities, filters, today statistics, recovery callback errors, login loop protection, horizontal overflow and automated accessibility rules. Set TEST_ACCOUNT_EMAIL and TEST_ACCOUNT_PASSWORD for a disposable confirmed test user to run the account lifecycle, registration and recovery checks. Manually check focus order, zoom and screen reader behavior before a public release.
