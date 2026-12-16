import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const origin = "http://127.0.0.1:3107";
const url = origin + "/api/account";
const data = {
  weeks: {},
  stock: { milk: 200 },
  favorites: [],
  cups: 7,
  chai: { milk: 100 },
};
const credentials = () => ({
  username: randomUUID().slice(0, 12),
  password: randomUUID(),
});
function client() {
  let cookie = "";
  return async (body, expected = 200) => {
    const response = await fetch(url, {
      headers: { origin, cookie, "Content-Type": "application/json" },
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
    });
    assert.equal(response.status, expected);
    const session = response.headers.get("set-cookie");
    if (session && body.action !== "logout") {
      assert.match(session, /HttpOnly/i);
      cookie = session.split(";")[0];
    }
    return response.json();
  };
}
test("invited accounts, multiple sessions, revision checks and revocation", async () => {
  const laptop = client(),
    phone = client(),
    other = client();
  const first = credentials();
  const invite = process.env.PREPPAL_INVITE_CODE;
  assert.ok(invite);
  await laptop({ action: "register", ...first, data, invite: "invalid" }, 403);
  await laptop({ action: "register", ...first, data, invite });
  const original = await laptop();
  assert.deepEqual(original.data, data);
  await phone({ action: "login", ...first, password: randomUUID() }, 401);
  await phone({ action: "login", ...first });
  assert.deepEqual(await phone(), original);
  const update = {
    action: "save",
    revision: original.revision,
    id: original.id,
    data: { ...data, cups: 4 },
  };
  await laptop({ ...update, data: { ...data, favorites: [999999] } }, 400);
  await laptop(update);
  await phone({ ...update, data }, 409);
  assert.equal((await phone()).data.cups, 4);
  await other({ action: "register", ...credentials(), invite, data });
  await other({ ...update, revision: 1 }, 409);
  assert.deepEqual((await other()).data, data);
  await laptop({ action: "logout" });
  assert.equal((await laptop()).id, undefined);
  await laptop({ ...update, revision: 1 }, 409);
  assert.equal((await phone()).data.cups, 4);
});
