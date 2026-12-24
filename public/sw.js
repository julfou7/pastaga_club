// Receives invitations, even when the game is closed. It keeps no file: the game always
// comes from the network, so a new version is never hidden by an old one.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("push", (e) => {
  let invite = {};
  try {
    invite = e.data.json();
  } catch {}
  const { title = "Pastaga Club", body = "Un ami t’attend.", code } = invite;
  e.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.png",
      lang: "fr",
      tag: "salon-" + code,
      renotify: true,
      data: { code },
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const { code } = e.notification.data ?? {};
  e.waitUntil(open(/^[A-Z2-9]{6}$/.test(code) ? code : null));
});
// An open game decides by itself: it may be in the middle of a throw.
async function open(code) {
  const games = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const game = games.find((c) => c.visibilityState === "visible") ?? games[0];
  if (!game) return self.clients.openWindow(code ? "/?salon=" + code + "&invite" : "/");
  if (code) game.postMessage({ invite: code });
  await game.focus();
}
