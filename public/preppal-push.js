self.addEventListener("push", event => {
  const count = event.data?.json().count;
  if (!Number.isInteger(count) || count < 1) return;
  event.waitUntil(self.registration.showNotification("PrepPal pantry reminder", {
    body: count === 1 ? "One pantry item needs a date check." : count + " pantry items need a date check.",
    tag: "preppal-expiry",
    icon: "/icons/preppal-192.png",
    data: "/?tab=pantry",
  }));
});

self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data));
});
