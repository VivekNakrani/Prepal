# PrepPal

Use Node 24 or newer. Run `npm ci`, set PREPPAL_INVITE_CODE in .env.local to a long random value and run `npm run build` then `npm start -- --hostname 127.0.0.1`. Removing the code closes registration. Existing accounts can still sign in. Use Preferences to register. Copying guest data on signup leaves the original in that browser.

Local mode uses embedded PostgreSQL (PGlite) in .preppal. Run only one server against that directory. Back it up while stopped. Set DATABASE_URL for an external PostgreSQL database before starting a hosted server. Switching databases does not migrate accounts. The server creates prep_accounts and prep_sessions on first use. Never commit secrets, account data or cookies.

Each signed-in account has a single versioned JSON snapshot. Active tabs check for changes on focus and every 12 seconds. If writes conflict, export any unsaved edits before reloading. The export is a manual reference. No automatic merge or import yet. Signing out revokes the current session. Sessions expire after 30 days.

## Local integration test

With no DATABASE_URL configured, start an isolated service in one terminal after building.

```sh
PREPPAL_INVITE_CODE=testinvite PREPPAL_DATA_DIR="$(mktemp -d)/pg" npm start -- --hostname 127.0.0.1 --port 3107
```

In another terminal run `PREPPAL_INVITE_CODE=testinvite node --test tests/account.test.mjs`. This creates throwaway accounts. Stop the test service afterwards.

## Before hosting

Test the external database connection, enforce HTTPS, configure backups and recovery, replace the shared registration code with individual invitations, and add account recovery and shared rate limiting. The current username and password implementation uses Argon2id and opaque HttpOnly session cookies. Login throttling is per process. No password reset or external identity provider is configured.

## Pantry planning

Run `node --import tsx --test tests/planner.test.ts` for the meal planner tests. Pantry matches use logged quantities. For extra items use grams for dry rice, pasta, spinach, onion and cheese, or pc for eggs, bread slices and wraps. Priority markers are manual. Quick meals are suggestions only. If you cook one independently, update your stock manually.

Plan from pantry compares batch quantities across the 14 slots, limits oven batches to three servings and prep to five hours. The weekly shopping total includes chai and sides. It minimizes distinct items needed before considering priority ingredients, pack waste, past meals, favourites and estimated micronutrient coverage. It doesn't reserve stock across multiple weeks. Automatic drafts are opt-in under Preferences. The reminder export is an ICS snapshot for the current menu. Apply a preview first to export that plan.

Optional AI suggestions are disabled unless PREPPAL_AI_ENDPOINT (a trusted full chat completions URL) and PREPPAL_AI_MODEL are set in .env.local. PREPPAL_AI_KEY is optional for local servers. Restart after configuration. The service must accept JSON response mode. Signed-in users can explicitly request an idea from the Pantry screen. This sends up to 60 food names, quantities, units and priority flags to the configured endpoint. Model output is treated as an unverified dish idea. The app checks its listed amounts against stock and never automatically applies it to a plan.

### Local model and package dates

On this workstation, start the downloaded Qwen model with `npm run ai:local` in a separate terminal if it is stopped. PrepPal's local configuration uses the loopback model server. `PREPPAL_AI_JSON_SCHEMA=1` enables structured output for providers that support it. Signed-in users can request recipes from the Pantry screen. Ingredient amounts are checked. Review the generated title and steps before cooking.

Add the package date when logging or editing stock. When adding more of the same item, PrepPal keeps the earliest date for the combined quantity. Edit the date once you finish the earlier package. Pantry shows dates within three days and past dates. Push reminders use the signed-in browser's subscription and run once a minute while the PrepPal server is running. Set stable `PREPPAL_VAPID_PUBLIC` and `PREPPAL_VAPID_PRIVATE` keys on the server to enable subscriptions. Signing out ends the session and removes its subscription.
