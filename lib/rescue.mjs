// When the game cannot start or breaks down: one file that did not arrive is enough, and the framework then shows a blank
// page in English (#211). Each release does it: for about 45 s, some servers of Cloudflare have the new version and others
// the old one, and the files of a page are missing on the others (measured on 2026-12-29). The page waits until they all
// come, then reloads by itself: once, or twice when it fell on a server that lags behind. If that is not enough, a screen in
// French leads back to the game. What broke is noted, never who was playing (lib/breakdowns.mjs).

// Runs in the page before any file of the game, written as text in the layout: it can use nothing from outside.
// Gives `pastagaRescue(error, { file, soft })`, which says whether the page is about to reload. `soft`: no screen otherwise.
function guard(win, doc, version) {
  var memo = "pastaga-secours",
    pause = 300000, // ms before the page may reload by itself as if nothing had happened
    breath = 1500, // ms before a reload, and between two looks at the files
    longest = 90000, // ms to wait for the files, much more than a release takes
    looks = 3, // times in a row that the page must come with all its files in the cache: the servers take turns
    leaving = false,
    shown = null,
    state = ""; // "reload", then nothing more, or "screen"
  function read(store, key) {
    try {
      return win[store].getItem(key);
    } catch (e) {
      return null;
    }
  }
  function session() {
    try {
      return JSON.parse(read("sessionStorage", "pastaga") || read("localStorage", "pastaga"));
    } catch (e) {
      return null;
    }
  }
  // At most `most` times, even when each page breaks down in turn. Without a memory, never.
  function mayReload(most) {
    try {
      var last = (win.sessionStorage.getItem(memo) || "0 0").split(" "),
        fresh = Date.now() - Number(last[0]) < pause,
        count = fresh ? Number(last[1]) : 0;
      if (count >= most) return false;
      win.sessionStorage.setItem(memo, (fresh ? last[0] : Date.now()) + " " + (count + 1));
      return !!win.sessionStorage.getItem(memo);
    } catch (e) {
      return false;
    }
  }
  function note(error, file, again) {
    var game = session();
    if (game && (game.child || (game.game && game.game.kid))) return;
    if (read("localStorage", "pc-mesures") === "false" || read("localStorage", "pc-enfant") === "true") return;
    try {
      win.navigator.sendBeacon("/api/panne", JSON.stringify({
        version: version,
        kind: file ? "fichier" : "jeu",
        again: again,
        message: String((error && error.message) || error || "").slice(0, 400),
        stack: String((error && error.stack) || "").slice(0, 3000),
      }));
    } catch (e) {}
  }
  // Fetches the page and its files again until they all come. Those that came stay in the cache for the reload.
  function gather(done) {
    var got = {},
      good = 0,
      over = false,
      end = win.setTimeout(function () {
        finish(false);
      }, longest);
    function finish(well) {
      if (over) return;
      over = true;
      win.clearTimeout(end);
      done(well);
    }
    function look() {
      if (over) return;
      win.fetch(win.location.href, { cache: "no-store" })
        .then(function (res) {
          return res.ok ? res.text() : Promise.reject();
        })
        .then(function (page) {
          var files = page.match(/\/_next\/static\/[\w./~-]+\.(?:js|css)/g) || [];
          return Promise.all(files.filter(function (name, i) {
            return !got[name] && files.indexOf(name) === i;
          }).map(function (name) {
            return win.fetch(name).then(function (res) {
              return res.ok ? res.blob() : Promise.reject();
            }).then(function () {
              got[name] = true;
            });
          }));
        })
        .then(function () {
          good++;
        }, function () {
          good = 0;
        })
        .then(function () {
          if (good >= looks) finish(true);
          else win.setTimeout(look, breath);
        });
    }
    look();
  }
  function show(reloading) {
    var old = doc.getElementById("panne"),
      game = session(),
      child = read("localStorage", "pc-salon-enfant"),
      far = child && child !== "null",
      kept = game || far,
      lost = far || (game && game.local),
      box = doc.createElement("div");
    if (old) old.remove();
    box.id = "panne";
    box.setAttribute("role", reloading ? "status" : "alertdialog");
    box.setAttribute("aria-label", reloading ? "Rechargement" : "Le jeu a calé");
    box.innerHTML =
      "<style>#panne{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:16px;overflow:auto;background:linear-gradient(#0b86cd,#0768a5);color:#071c43;font:700 17px/1.4 'Nunito Variable',system-ui,sans-serif;text-align:center}" +
      "#panne *{box-sizing:border-box;margin:0}#panne section{width:min(100%,400px);display:grid;justify-items:center;gap:14px;padding:26px 22px 28px;background:#fff6dd;border:4px solid #071c43;border-radius:30px;box-shadow:inset 0 -6px #edcd98,0 6px 0 #071c43}" +
      "#panne h1{font:400 30px/1.1 'Lilita One','Trebuchet MS',sans-serif}#panne svg{width:96px;height:72px}" +
      "#panne button{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;padding:8px 18px;color:#071c43;font:400 22px/1.1 'Lilita One','Trebuchet MS',sans-serif;border:3px solid #071c43;border-radius:20px;background:#fffbee;box-shadow:0 4px 0 #071c43,inset 0 -3px #e6bd78;cursor:pointer}" +
      "#panne button.go{background:linear-gradient(#ffde39,#ffbf08);box-shadow:0 4px 0 #071c43,inset 0 -4px #ef8700}#panne button:focus-visible{outline:3px solid #087ec6;outline-offset:3px}</style>" +
      "<section><svg viewBox='0 0 96 72' aria-hidden='true'><ellipse cx='48' cy='63' rx='40' ry='6' fill='#e3c18c'/><circle cx='40' cy='36' r='27' fill='#aebccb' stroke='#071c43' stroke-width='4'/><path d='M16 27q24 13 48 0M16 45q24 13 48 0' fill='none' stroke='#5d7086' stroke-width='3'/><circle cx='80' cy='54' r='9' fill='#ffca1c' stroke='#071c43' stroke-width='4'/></svg>" +
      (reloading
        ? "<h1>Ça recharge…</h1><p>Quelques secondes, et le jeu revient.</p>"
        : "<h1>Oups, le jeu a calé</h1><p>" +
          (win.navigator.onLine === false
            ? "Tu n’as plus de réseau. Le jeu repart dès qu’il revient."
            : kept ? "Ta partie est gardée." : "Recharge pour revenir au jeu.") +
          "</p><button type='button' class='go'>" + (kept ? "Reprendre la partie" : "Recharger le jeu") + "</button>" +
          (kept ? "<button type='button' class='home'>" + (lost ? "Quitter la partie" : "Retour à l’accueil") + "</button>" : "")) +
      "</section>";
    // Beside the page, not in it. React may still sweep it away: the observer below puts it back.
    shown = box;
    doc.documentElement.appendChild(box);
    if (reloading) return;
    var go = box.querySelector(".go"),
      home = box.querySelector(".home");
    go.onclick = function () {
      win.location.reload();
    };
    go.focus();
    // The game itself may be what breaks the page: the home screen must not open it again. The seat of an online game waits.
    if (home)
      home.onclick = function () {
        ["sessionStorage", "localStorage"].forEach(function (store) {
          try {
            win[store].removeItem("pastaga");
          } catch (e) {}
        });
        try {
          win.localStorage.removeItem("pc-salon-enfant");
        } catch (e) {}
        win.location.replace(win.location.pathname);
      };
  }
  function rescue(error, how) {
    how = how || {};
    // The same words as `isMissing` below.
    var file = how.file || /dynamically imported module|module script|preload/i.test((error && error.message) || "");
    if (leaving || state === "screen") return false;
    if (state === "reload") return true;
    var offline = win.navigator.onLine === false;
    if (!offline && mayReload(file ? 2 : 1)) {
      state = "reload";
      note(error, file, false);
      show(true);
      if (file)
        gather(function (well) {
          if (well) return win.location.reload();
          state = "screen";
          note(error, file, true);
          show(false);
        });
      else
        win.setTimeout(function () {
          win.location.reload();
        }, breath);
      return true;
    }
    if (how.soft) return false;
    state = "screen";
    note(error, file, true);
    show(false);
    if (offline)
      win.addEventListener("online", function () {
        win.location.reload();
      });
    return false;
  }
  win.pastagaRescue = rescue;
  // The player leaves or reloads: files still on their way are dropped, nothing is broken.
  win.addEventListener("beforeunload", function () {
    leaving = true;
    // A page that stays after all.
    win.setTimeout(function () {
      leaving = false;
    }, 3000);
  });
  // A script or a style of the game that did not arrive. These errors do not bubble.
  win.addEventListener("error", function (e) {
    var from = e.target,
      address = from && from !== win && (from.src || from.href);
    if (address && /^(SCRIPT|LINK)$/.test(from.tagName) && address.indexOf("/_next/static/") > 0)
      rescue("Fichier absent : " + address.split("/").pop().split("?")[0], { file: true });
  }, true);
  // The blank page of the framework, when even our own error page could not come.
  new win.MutationObserver(function () {
    if (shown && !shown.isConnected) doc.documentElement.appendChild(shown);
    if (doc.documentElement.id === "__next_error__") rescue("Page d’erreur du cadre");
  }).observe(doc.documentElement, { attributes: true, attributeFilter: ["id"], childList: true });
}
export const rescueScript = (version) => `(${guard})(window,document,${JSON.stringify(version)})`;

// A part of the game loaded later, such as the terrain, did not arrive.
export const isMissing = (error) => /dynamically imported module|module script|preload/i.test(error?.message ?? "");
