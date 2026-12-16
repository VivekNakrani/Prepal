import { createRequire } from "node:module";
import type { PushSubscription } from "web-push";
import { expiring } from "../../expiry";
import { berlin } from "../../menu";
import type { Data } from "../../store";
import { database } from "./database";
const webPush: typeof import("web-push") = createRequire(import.meta.url)(
  "web-push",
);

const publicKey = () => process.env.PREPPAL_VAPID_PUBLIC;
export function pushKey() {
  return process.env.PREPPAL_VAPID_PRIVATE && publicKey()
    ? publicKey()
    : undefined;
}

export function supportedEndpoint(endpoint: string) {
  const url = URL.parse(endpoint);
  if (
    !url ||
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    return false;
  return (
    ((url.hostname === "fcm.googleapis.com" &&
      url.pathname.startsWith("/fcm/send/")) ||
      (url.hostname === "updates.push.services.mozilla.com" &&
        url.pathname.startsWith("/wpush/")) ||
      (url.hostname === "web.push.apple.com" &&
        url.pathname.startsWith("/"))) &&
    /^\/[\w./:-]+$/.test(url.pathname)
  );
}

export async function sendExpiryNotifications(
  send = webPush.sendNotification.bind(webPush),
) {
  const key = pushKey();
  if (!key) return;
  const query = await database();
  const now = Date.now();
  const today = new Date(berlin(now)).toISOString().slice(0, 10);
  const rows = await query(
    `SELECT endpoint, subscription, snapshot FROM prep_push
   JOIN prep_sessions ON session_digest=digest JOIN prep_accounts ON owner_id=id
   WHERE expires>now() AND last_day IS DISTINCT FROM $1 AND retry_after<=now()`,
    [today],
  );
  for (const row of rows) {
    const count = expiring(row.snapshot as Data, now).length;
    if (!count) continue;
    const endpoint = String(row.endpoint);
    if (!supportedEndpoint(endpoint)) continue;
    const claimed = await query(
      `UPDATE prep_push SET retry_after=now()+interval '15 minutes'
     WHERE endpoint=$1 AND last_day IS DISTINCT FROM $2 AND retry_after<=now() RETURNING endpoint`,
      [endpoint, today],
    );
    if (!claimed.length) continue;
    try {
      await send(
        row.subscription as PushSubscription,
        JSON.stringify({ count }),
        {
          vapidDetails: {
            subject: "https://preppal.local",
            publicKey: key,
            privateKey: process.env.PREPPAL_VAPID_PRIVATE!,
          },
          TTL: 3600,
          timeout: 10000,
        },
      );
      await query("UPDATE prep_push SET last_day=$2 WHERE endpoint=$1", [
        endpoint,
        today,
      ]);
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410)
        await query("DELETE FROM prep_push WHERE endpoint=$1", [endpoint]);
    }
  }
}
