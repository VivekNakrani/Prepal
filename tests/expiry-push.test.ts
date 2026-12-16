import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import { database } from "../src/app/api/account/database";
import { sendExpiryNotifications } from "../src/app/api/account/push";
import { initial } from "../src/app/store";
import { berlin } from "../src/app/menu";
const webPush: typeof import("web-push") = createRequire(import.meta.url)(
  "web-push",
);

test("expiry delivery claims one notification per day and signs out cleanly", async () => {
  process.env.PREPPAL_DATA_DIR = "memory://";
  delete process.env.DATABASE_URL;
  const keys = webPush.generateVAPIDKeys();
  process.env.PREPPAL_VAPID_PUBLIC = keys.publicKey;
  process.env.PREPPAL_VAPID_PRIVATE = keys.privateKey;
  const query = await database();
  const id = randomUUID();
  const date = new Date(berlin(Date.now())).toISOString().slice(0, 10);
  const endpoint = "https://fcm.googleapis.com/fcm/send/testing";
  await query(
    "INSERT INTO prep_accounts(id,username,password_hash,snapshot) VALUES($1,'fixture','fixture',$2::jsonb)",
    [
      id,
      JSON.stringify({
        ...initial,
        stock: { eggs: 2 },
        expiry: { eggs: date },
      }),
    ],
  );
  await query(
    "INSERT INTO prep_sessions(digest,owner_id) VALUES('fixture',$1)",
    [id],
  );
  await query(
    "INSERT INTO prep_push(endpoint,session_digest,subscription) VALUES($1,'fixture',$2::jsonb)",
    [endpoint, JSON.stringify({ endpoint })],
  );
  const sent: object[] = [];
  const send: typeof webPush.sendNotification = async (
    _subscription,
    payload,
  ) => {
    sent.push(JSON.parse(String(payload)));
    return { statusCode: 201, body: "", headers: {} };
  };
  await Promise.all([
    sendExpiryNotifications(send),
    sendExpiryNotifications(send),
  ]);
  await sendExpiryNotifications(send);
  assert.deepEqual(sent, [{ count: 1 }]);
  await query("DELETE FROM prep_sessions WHERE digest='fixture'");
  assert.equal((await query("SELECT endpoint FROM prep_push")).length, 0);
});
