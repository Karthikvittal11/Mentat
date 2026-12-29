# MNT-034 authentication checks

On 29 December 2026, the tests in `web/tests/auth.spec.ts` and `web/tests/auth-routing.spec.ts` ran against the live Mentat web service: 8 passed and 2 were skipped because no disposable account credentials were supplied to that test runner. The passing checks covered signed-out dashboard access, registration password validation, cancelled OAuth callback handling, incomplete recovery callback handling, and auth routing.

A separate browser smoke check using a disposable account passed registration, logout, redirect from the private dashboard, password login, dashboard and profile reload, and task persistence. The smoke check did not test email delivery.

MNT-034 is **Done for the personal beta scope**: registration, password login, logout, and private-page access were verified. The owner moved the unverified reset-link check to MNT-021, which remains Deferred. MNT-021 still requires a working sender and test inbox to verify one-time use and expiry; this document does not claim those checks passed.

To repeat the public checks from `web/`, run `npx playwright test tests/auth.spec.ts tests/auth-routing.spec.ts` with `PLAYWRIGHT_BASE_URL` set to the intended environment. The cloud test runner used `PLAYWRIGHT_IGNORE_HTTPS_ERRORS=true` only for its local proxy certificate; do not use that setting to assess the deployed TLS certificate.
