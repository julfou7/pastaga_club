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
  e.waitUntil(tellGame({ title, body, code }));
  e.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/icon-192.png",
      // Android only keeps its outline, in white, in the bar at the top of the phone.
      badge: "/badge-96.png",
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
// A game on screen shows it too: a notification is easily missed while playing.
async function tellGame(rung) {
  const games = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  for (const c of games) if (c.visibilityState === "visible") c.postMessage({ rung });
}
// An open game decides by itself: it may be in the middle of a throw.
async function open(code) {
  const games = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const game = games.find((c) => c.visibilityState === "visible") ?? games[0];
  if (!game) return self.clients.openWindow(code ? "/?salon=" + code + "&invite" : "/");
  if (code) game.postMessage({ invite: code });
  await game.focus();
}
