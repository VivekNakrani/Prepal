import { pushKey, supportedEndpoint } from "./push";
import { generateIdea } from "./idea";
import type { Data } from "../../store";
import { NextRequest, NextResponse } from "next/server";
import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { hash, verify } from "@node-rs/argon2";
import { database } from "./database";
import { requestSchema } from "./schema";

const cookie = "prep_session";
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const session = (req: NextRequest) =>
  digest(req.cookies.get(cookie)?.value || "");
const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status: number) => reply({ error }, status);
export async function GET(req: NextRequest) {
  const inviteRequired = Boolean(process.env.PREPPAL_INVITE_CODE);
  if (!req.cookies.has(cookie)) return reply({ inviteRequired });
  const query = await database();
  const [account] = await query(
    `SELECT id,username,revision,snapshot AS data FROM prep_accounts
 JOIN prep_sessions ON owner_id=id WHERE digest=$1 AND expires>now()`,
    [session(req)],
  );
  return reply(
    account
      ? {
          ...account,
          pushKey: pushKey(),
          aiHost:
            process.env.PREPPAL_AI_MODEL && process.env.PREPPAL_AI_ENDPOINT
              ? URL.parse(process.env.PREPPAL_AI_ENDPOINT)?.host
              : undefined,
        }
      : { inviteRequired },
  );
}

const attempts = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const recent = (attempts.get(key) || []).filter((t) => t > now - 60000);
  if (recent.length >= 10) return true;
  if (attempts.size >= 5000) attempts.delete(attempts.keys().next().value!);
  attempts.set(key, [...recent, now]);
  return false;
}
export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    !/^https?:\/\//.test(origin) ||
    URL.parse(origin)?.host !== req.headers.get("host") ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Invalid request.", 403);
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 2000000)
    return fail("Account request too large or empty.", 413);
  const result = requestSchema.safeParse(await req.json().catch(() => null));
  if (!result.success)
    return fail("Check your account details or saved meal data.", 400);
  const input = result.data;
  const query = await database();
  if (input.action === "logout") {
    await query("DELETE FROM prep_sessions WHERE digest=$1", [session(req)]);
    const response = reply({ ok: true });
    response.cookies.delete(cookie);
    return response;
  }
  if (input.action === "push") {
    if (!pushKey() || !supportedEndpoint(input.subscription.endpoint))
      return fail("This browser’s push endpoint is unsupported.", 400);
    const [active] = await query(
      "SELECT digest FROM prep_sessions WHERE digest=$1 AND expires>now()",
      [session(req)],
    );
    if (!active) return fail("Sign in to manage pantry notifications.", 401);
    const endpoint = input.subscription.endpoint;
    if (input.enabled)
      await query(
        `INSERT INTO prep_push(endpoint,session_digest,subscription)
      SELECT $1,digest,$2::jsonb FROM prep_sessions WHERE digest=$3 AND expires>now()
      ON CONFLICT(endpoint) DO UPDATE SET session_digest=excluded.session_digest,subscription=excluded.subscription`,
        [endpoint, JSON.stringify(input.subscription), session(req)],
      );
    else
      await query(
        "DELETE FROM prep_push WHERE endpoint=$1 AND session_digest=$2",
        [endpoint, session(req)],
      );
    return reply({ ok: true });
  }
  if (input.action === "idea") {
    if (!process.env.PREPPAL_AI_MODEL || !process.env.PREPPAL_AI_ENDPOINT)
      return fail("AI is disabled.", 404);
    const [row] = await query(
      "SELECT snapshot FROM prep_accounts JOIN prep_sessions ON owner_id=id WHERE digest=$1 AND expires>now() AND id=$2 AND revision=$3",
      [session(req), input.id, String(input.revision)],
    );
    if (!row)
      return fail("Refresh your pantry before requesting an idea.", 409);
    if (limited("idea:" + input.id)) return fail("Try again in a minute.", 429);
    try {
      return reply(await generateIdea(row.snapshot as Data));
    } catch {
      return fail(
        "No verified ingredient list available. Try a local recipe instead.",
        422,
      );
    }
  }
  if (input.action === "save") {
    const [saved] = await query(
      `UPDATE prep_accounts SET snapshot=$1::jsonb,revision=revision+1
 WHERE id=(SELECT owner_id FROM prep_sessions WHERE digest=$2 AND expires>now())
 AND id=$3 AND revision=$4 RETURNING revision`,
      [
        JSON.stringify(input.data),
        session(req),
        input.id,
        String(input.revision),
      ],
    );
    return saved
      ? reply(saved)
      : fail(
          "Session or plan changed. Reload to see the latest saved version.",
          409,
        );
  }
  if (limited(input.username)) return fail("Try again in a minute.", 429);
  let id: string;
  if (input.action === "register") {
    const invite = process.env.PREPPAL_INVITE_CODE;
    if (
      !invite ||
      !timingSafeEqual(
        Buffer.from(digest(invite)),
        Buffer.from(digest(input.invite)),
      )
    )
      return fail("An active invitation is required.", 403);
    id = randomUUID();
    const rows = await query(
      `INSERT INTO prep_accounts(id,username,password_hash,snapshot)
 VALUES($1,$2,$3,$4::jsonb) ON CONFLICT DO NOTHING RETURNING id`,
      [
        id,
        input.username,
        await hash(input.password),
        JSON.stringify(input.data),
      ],
    );
    if (!rows.length) return fail("Choose another username.", 409);
  } else {
    const [user] = await query(
      "SELECT id,password_hash FROM prep_accounts WHERE username=$1",
      [input.username],
    );
    if (!user || !(await verify(String(user.password_hash), input.password)))
      return fail("Check your username and password.", 401);
    id = String(user.id);
  }
  const token = randomBytes(32).toString("base64url");
  await query("DELETE FROM prep_sessions WHERE digest=$1 OR expires<=now()", [
    session(req),
  ]);
  await query("INSERT INTO prep_sessions(digest,owner_id) VALUES($1,$2)", [
    digest(token),
    id,
  ]);
  const response = reply({ ok: true });
  response.cookies.set(cookie, token, {
    httpOnly: true,
    secure: origin.startsWith("https:"),
    sameSite: "lax",
    path: "/",
    maxAge: 2592000,
  });
  return response;
}
