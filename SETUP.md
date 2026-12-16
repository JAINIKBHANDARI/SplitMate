# Running SplitMate

Use Node 22.21 or a newer supported Node 22 release, npm and MongoDB. Run `npm ci` in both `backend` and `frontend`. Preserve any existing .env files. The tracked .env.example files show the variables for a new installation.

## Restore access to the hosted app

1. In the [Render dashboard](https://dashboard.render.com/), open the SplitMate API service and choose Environment. Set `FRONTEND_URL=https://getsplitmate.vercel.app`. If ALLOWED_ORIGINS already exists, include that exact origin in its comma-separated list. Save the changes and restart the service using the updated environment. This also works with the older API. Never allow every Vercel subdomain.
2. In Vercel, the production frontend uses `VITE_API_URL=https://splitmate-backend-z4pm.onrender.com/api`. Rebuild the frontend only if changing its variables or code. Keep MongoDB credentials and JWT_SECRET on Render.
3. Open [login](https://getsplitmate.vercel.app/login) and [signup](https://getsplitmate.vercel.app/signup). In browser network tools, an OPTIONS request for either form should return 204 and `Access-Control-Allow-Origin: https://getsplitmate.vercel.app`. A GET to [health](https://splitmate-backend-z4pm.onrender.com/api/health) by itself cannot prove browser access. After updating the API, HTTP 503 there means MongoDB or JWT configuration needs attention. Older versions always respond with OK.
4. If the database is unavailable, verify the database user and the Render outbound addresses in the Atlas network access list. A successful local connection only verifies access from the development machine.

## Google sign-in

1. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview) in the intended Google Cloud project. Under Branding set the app name, support email and developer contact. Add the live app domain and published privacy and terms URLs when applicable. Under Audience choose External for a public app or Internal for a Workspace organization. Add test users while the project is in testing. Use only the basic identity scopes for email and profile.
2. Open [Clients](https://console.cloud.google.com/auth/clients), choose Create client and select **Web application**. Under **Authorized JavaScript origins** add `http://localhost` and `http://localhost:5173` for development. Add the exact production frontend origin, `https://getsplitmate.vercel.app` for this deployment. Include any additional stable frontend domains separately. Origins omit paths, query strings and trailing slashes. Use localhost for local Google tests.
3. Leave **Authorized redirect URIs** empty. The [Google Identity Services popup button](https://developers.google.com/identity/gsi/web/guides/display-button) supplies an ID token to the JavaScript callback. This flow has no authorization code, PKCE exchange, redirect callback or client secret. Set `GOOGLE_CLIENT_ID` on Render and in backend/.env for local development. Never put a secret in a VITE variable.
4. Restart the API and refresh the login page. The updated login and signup screens read the public ID from `GET /api/auth/providers` and load the Google button only when configured. **If keeping the older frontend live**, also set `VITE_GOOGLE_CLIENT_ID` to the same public ID in Vercel and rebuild. Verify in a clean browser with an approved test account. Closing the popup leaves the form available. On a matching password account, enter the current SplitMate password to approve linking. Cancel to leave the account unchanged. A third-party address outside Gmail and Workspace must first have a password account.
5. Check the same user ID and groups after signing out and signing back in with each method. Test a rejected password and a cancelled popup. If using strict security headers allow the [Google Identity Services resources and popup policy](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). A restrictive Cross-Origin-Opener-Policy can block the popup. Use `same-origin-allow-popups` where needed.

The server issues a ten-minute, single-use nonce from `POST /api/auth/google/challenge`. The browser submits the signed credential as JSON to `POST /api/auth/google`. The API uses [Google's verifier](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token), checks the audience, issuer, expiration, verified email and challenge, then identifies the account by the stable subject. Successful sign-in issues the existing SplitMate bearer JWT. This flow uses no ambient authentication cookie. Rate limits apply per API process and IP. Use a shared rate-limit store or gateway before scaling to multiple instances.

## Local variables

Set these in `frontend/.env` or `frontend/.env.local`. An existing VITE_API_URL can point at a remote API, so override it before local test writes.

```dotenv
VITE_API_URL=http://localhost:5000/api
```

Set these in `backend/.env`.

```dotenv
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/splitmate
JWT_SECRET=<private-random-secret>
FRONTEND_URL=http://localhost:5173
GOOGLE_CLIENT_ID=<web-client-id>.apps.googleusercontent.com
SMTP_URL=smtps://<encoded-user>:<encoded-password>@<smtp-host>:465
MAIL_FROM=SplitMate <verified-sender@example.com>
```

Generate a new installation's secret with `node -p "require('node:crypto').randomBytes(48).toString('hex')"`. Keep the current JWT_SECRET on an existing installation. URL-encode SMTP credentials. For a local mail catcher use its SMTP URL and inspect its inbox. An example for a local-only test listener is `smtp://127.0.0.1:1025/?ignoreTLS=true`. Use encrypted transport in production. Password recovery needs both SMTP variables and FRONTEND_URL. Without them, the API returns an explicit unavailable error. Existing reset links from before this change need to be requested again. New tokens are emailed once, stored as hashes, expire after one hour and invalidate previous sessions on reset. Delivery failures are logged without tokens. Check delivery with a real mailbox before launch.

Run `npm run dev` in each directory and open [the local app](http://localhost:5173). Leaving GOOGLE_CLIENT_ID blank enables email-only authentication.

## Render and Vercel

- **Render** uses root `backend`, build command `npm ci` and start command `npm start`. Use Render's PORT. Set MONGO_URI, the existing JWT_SECRET, GOOGLE_CLIENT_ID, FRONTEND_URL, SMTP_URL and MAIL_FROM on the service. FRONTEND_URL is the full public HTTPS frontend origin. ALLOWED_ORIGINS is optional. When set, it replaces the browser allowlist and must include FRONTEND_URL and every other allowed origin, comma separated. Configure TRUST_PROXY_HOPS only for the verified number of trusted proxies in front of the service. Check that client rate limits are independent behind the proxy. The [Render free web service](https://render.com/docs/free) blocks outbound ports 25, 465 and 587. Use a mail provider with an allowed encrypted submission port or a service plan with SMTP access.
- **Vercel** uses root `frontend`, framework Vite, build command `npm run build` and output `dist`. Set VITE_API_URL to the Render HTTPS URL ending in `/api`. Set the appropriate variables separately for preview and production. The existing vercel.json handles SPA deep links. Use an explicitly authorized stable origin for Google preview testing.
- **Data** stays in the existing collections. Mongoose adds optional fields and indexes, including sparse unique Google subjects and request keys, and a TTL index on the new Google challenge collection. Verify index creation is enabled or provision these schema indexes before opening sign-ins. No data reseeding is necessary. Existing invite codes continue to work. A raw group ID no longer grants access. Receipts up to 2 MB are stored in MongoDB. Recurring bills are reviewed before recording. Settlement records do not move money.
- Verify `/api/health`, sign-in and a read-only authenticated group query after configuration. The new health route checks connection state and the presence of JWT_SECRET.

## Checks

- `npm --prefix frontend test` runs formatter and allocation tests. `npm --prefix frontend run build` creates production assets.
- `npm --prefix backend test` runs the existing API suites and new integration tests. It creates a random test database on loopback, then removes only that temporary database. Set TEST_MONGO_PORT if the test server is on a different port. It supplies local signing keys and captures recovery mail in process.
- For Playwright use a separate local API on port 5098, a disposable test-only database, a separate JWT_SECRET and FRONTEND_URL set to `http://127.0.0.1:5189`. Leave Google environment variables blank for password tests. Run `npx playwright install chromium` in frontend, then `npm run test:e2e`. The config launches Vite on port 5189 and overrides the API URL. E2E_BASE_URL may instead point at a local preview built with the test API URL. Set its origin on the local API as well. The Google browser test uses an intercepted SDK and local API fixtures. The optional E2E_MAIL check expects a loopback test-only SMTP capture harness returning the most recent token at http://127.0.0.1:2538. Never expose a capture harness on a public interface.
