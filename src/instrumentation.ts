export async function register() {
  if (
    process.env.NEXT_RUNTIME !== "nodejs" ||
    !process.env.PREPPAL_VAPID_PRIVATE ||
    process.env.NEXT_PHASE === "phase-production-build"
  )
    return;
  const { sendExpiryNotifications } = await import("./app/api/account/push");
  const state = globalThis as typeof globalThis & {
    prepExpiryTimer?: ReturnType<typeof setInterval>;
  };
  if (state.prepExpiryTimer) return;
  let running = false;
  async function check() {
    if (running) return;
    running = true;
    try {
      await sendExpiryNotifications();
    } catch {
      console.error("PrepPal expiry reminder check failed.");
    } finally {
      running = false;
    }
  }
  state.prepExpiryTimer = setInterval(check, 60_000);
  state.prepExpiryTimer.unref();
}
