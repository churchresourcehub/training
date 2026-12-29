// Shows an alert when one arrives, and opens the app when it's tapped. It keeps nothing offline.
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "New alert", { body: d.body || "", icon: "/apple-icon", tag: d.url || "alert", data: { url: d.url || "/challenges" } }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const to = new URL(e.notification.data && e.notification.data.url || "/challenges", self.location.origin); if (to.origin !== self.location.origin) return;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((w) => (w[0] ? w[0].focus().then((c) => c.navigate(to.href)) : self.clients.openWindow(to.href))));
});
