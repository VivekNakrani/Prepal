"use client";
import { useEffect, useState } from "react";
import { accountRequest } from "./account";

export function ExpiryPush({ publicKey }: { publicKey: string }) {
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const supported =
    typeof window !== "undefined" &&
    "PushManager" in window &&
    "serviceWorker" in navigator &&
    "Notification" in window;
  useEffect(() => {
    if (!supported) return;
    navigator.serviceWorker
      .getRegistration("/")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((subscription) => setEnabled(!!subscription))
      .catch(() => {});
  }, [supported]);
  if (!supported)
    return (
      <small>
        Pantry push reminders require a browser with Web Push support.
      </small>
    );
  async function change() {
    setBusy(true);
    setMessage("");
    try {
      if (!enabled && (await Notification.requestPermission()) !== "granted") {
        setMessage("Allow notifications in this browser to receive reminders.");
        return;
      }
      await navigator.serviceWorker.register("/preppal-push.js");
      const registration = await navigator.serviceWorker.ready;
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: publicKey,
        }));
      const { endpoint, keys } = subscription.toJSON();
      await accountRequest({
        action: "push",
        subscription: { endpoint, keys },
        enabled: !enabled,
      });
      if (enabled) await subscription.unsubscribe();
      setEnabled(!enabled);
      setMessage(
        enabled
          ? "Pantry notifications disabled."
          : "Pantry notifications enabled on this browser.",
      );
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Could not change notifications.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="panel padded stack">
      <button className="sub" type="button" disabled={busy} onClick={change}>
        {enabled
          ? "Disable pantry notifications"
          : "Enable pantry notifications"}
      </button>
      <small>
        One reminder per day for logged package dates within three days or past
        due.
      </small>
      {message && <small role="status">{message}</small>}
    </div>
  );
}
