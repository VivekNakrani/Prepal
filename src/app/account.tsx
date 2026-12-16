"use client";
import { useEffect, useRef, useState } from "react";
import { initial, type Data } from "./store";

export type Account = {
  pushKey?: string;
  aiHost?: string;
  offline?: false;
  inviteRequired?: false;
  id: string;
  username: string;
  revision: number;
  data: Data;
};
export type Session =
  Account | { id?: undefined; inviteRequired?: boolean; offline?: boolean };
export async function accountRequest(body?: object) {
  const response = await fetch("/api/account", {
    cache: "no-store",
    signal: AbortSignal.timeout(
      body && "action" in body && body.action === "idea" ? 38000 : 15000,
    ),
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const value = await response.json();
  if (!response.ok) throw new Error(value.error || "Server unavailable.");
  return value;
}

export function useSync(
  account: Account | undefined,
  receive: (data: Data) => void,
) {
  const [status, setStatus] = useState("");
  const revision = useRef(account?.revision);
  const pending = useRef<Data | null>(null);
  const writing = useRef(false);
  const callback = useRef(receive);
  useEffect(() => {
    callback.current = receive;
  });
  async function flush() {
    if (!account || writing.current || !pending.current) return;
    writing.current = true;
    setStatus("Saving…");
    try {
      while (pending.current) {
        const data: Data = pending.current;
        const saved = await accountRequest({
          action: "save",
          id: account.id,
          revision: revision.current,
          data,
        });
        revision.current = saved.revision;
        if (pending.current === data) pending.current = null;
      }
      setStatus("");
    } catch (e) {
      setStatus(
        "Unsaved changes. " +
          (e instanceof Error ? e.message : "Check your connection."),
      );
    } finally {
      writing.current = false;
    }
  }
  useEffect(() => {
    if (!account) return;
    let active = true,
      reading = false;
    async function refresh() {
      if (document.hidden || pending.current || reading) return;
      reading = true;
      try {
        const result: Session = await accountRequest();
        if (!active || pending.current) return;
        if (!result.id || result.id !== account?.id) {
          location.reload();
          return;
        }
        if (result.revision > revision.current!) {
          revision.current = result.revision;
          callback.current(result.data);
        }
        setStatus("");
      } catch {
        if (active && !pending.current)
          setStatus("Sync unavailable. Reconnecting…");
      } finally {
        reading = false;
      }
    }
    function warn(e: BeforeUnloadEvent) {
      if (pending.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    const interval = setInterval(refresh, 12000);
    window.addEventListener("focus", refresh);
    window.addEventListener("beforeunload", warn);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("beforeunload", warn);
    };
  }, [account]);
  return {
    status,
    flush,
    idea: account?.aiHost
      ? {
          host: account.aiHost,
          request: () =>
            accountRequest({
              action: "idea",
              id: account.id,
              revision: revision.current,
            }),
        }
      : undefined,
    update(data: Data) {
      pending.current = data;
      void flush();
    },
    dirty: !!pending.current,
  };
}

export function AccountPanel({
  session,
  data,
  dirty,
}: {
  session: Session;
  data: Data;
  dirty: boolean;
}) {
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  if (session.offline)
    return <p>Device only · Reopen PrepPal on the server to sync.</p>;
  return (
    <form
      className="stack accountPanel"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        setBusy(true);
        setMessage("");
        try {
          await accountRequest(
            session.id
              ? { action: "logout" }
              : {
                  action: register ? "register" : "login",
                  username: form.get("username"),
                  password: form.get("password"),
                  ...(register
                    ? {
                        invite: form.get("invite"),
                        data: form.has("copy") ? data : initial,
                      }
                    : {}),
                },
          );
          if (session.id && "serviceWorker" in navigator) {
            void navigator.serviceWorker
              .getRegistration("/")
              .then(async (registration) => {
                const subscription =
                  await registration?.pushManager.getSubscription();
                await subscription?.unsubscribe();
              })
              .catch(() => {});
          }
          location.reload();
        } catch (e) {
          setMessage(e instanceof Error ? e.message : "Could not connect.");
          setBusy(false);
        }
      }}
    >
      {session.id ? (
        <>
          <strong>Syncing as {session.username}</strong>
          <p>Signing out returns to this browser’s separate meal plan.</p>
        </>
      ) : (
        <>
          <strong>
            {register ? "Create an account" : "Sync across devices"}
          </strong>
          <p>
            Your current plan is saved in this browser. Sign in to open your
            account’s plan.
          </p>
          <label>
            Username
            <input
              name="username"
              required
              autoComplete="username"
              pattern={"^[a-zA-Z0-9_\\-]{3,32}$"}
              placeholder="3–32 letters, numbers, _ or -"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={12}
              maxLength={128}
              placeholder="At least 12 characters"
            />
          </label>
          {register && (
            <>
              <label>
                Invitation code
                <input
                  name="invite"
                  type="password"
                  required
                  autoComplete="off"
                />
              </label>
              <label>
                <input type="checkbox" name="copy" /> Copy this browser’s plan
                and pantry into my new account
              </label>
            </>
          )}
        </>
      )}
      {message && <p role="alert">{message}</p>}
      <button className="primary" disabled={busy || dirty}>
        {session.id ? "Sign out" : register ? "Create account" : "Sign in"}
      </button>
      {!session.id && session.inviteRequired && (
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            setRegister(!register);
            setMessage("");
          }}
        >
          {register ? "Back to sign in" : "I have an invitation"}
        </button>
      )}
    </form>
  );
}
