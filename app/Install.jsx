"use client";
import { useEffect, useState } from "react";
import { Compass, Download, Ellipsis, EllipsisVertical, Share, SquarePlus, X } from "lucide-react";
import { isInsideApp } from "../lib/google.mjs";
import { isInstalled, platform, shouldSuggest, wayOut } from "../lib/install.mjs";
import { copy } from "../lib/share.mjs";

const key = "pc-install";
function recall() {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}
function remember(value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
const insideApp = () => isInsideApp(navigator.userAgent, isInstalled(window));
const browserOf = (os) => (os === "ios" ? "Safari" : "ton navigateur");
// Leaves for the real browser. Resolves to false when the page is still there a moment later: the app said no.
// Must be called straight from a tap.
function goOut() {
  const way = wayOut(navigator.userAgent, platform(navigator), location.href);
  if (!way) return Promise.resolve(false);
  return new Promise((done) => {
    const left = () => end(true),
      look = () => document.hidden && left(),
      timer = setTimeout(() => end(false), 1500);
    function end(gone) {
      clearTimeout(timer);
      removeEventListener("pagehide", left);
      document.removeEventListener("visibilitychange", look);
      done(gone);
    }
    addEventListener("pagehide", left);
    document.addEventListener("visibilitychange", look);
    try {
      if (way.apart) window.open(way.url, "_blank");
      else location.href = way.url;
    } catch {
      end(false);
    }
  });
}
// `os` stays empty on a computer, in the installed game and until the page has loaded.
export function useInstall() {
  const [os, setOs] = useState(""),
    [suggest, setSuggest] = useState(false),
    [inside, setInside] = useState(false);
  useEffect(() => {
    const device = platform(navigator);
    if (device === "desktop" || isInstalled(window)) return;
    const refresh = () => {
      setInside(insideApp());
      const memo = recall(),
        prompt = window.pastagaInstall;
      setOs(memo?.done && !prompt ? "" : device);
      setSuggest(shouldSuggest(memo, prompt));
    };
    const done = () => {
      window.pastagaInstall = null;
      remember({ done: true });
      setOs("");
    };
    refresh();
    window.addEventListener("pastaga-install", refresh);
    window.addEventListener("appinstalled", done);
    return () => {
      window.removeEventListener("pastaga-install", refresh);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  function later() {
    remember({ at: Date.now() });
    setSuggest(false);
  }
  // Opens the browser's own window. Returns false when the player has to use the browser menu.
  // Inside another app, leaves for the real browser first.
  async function install() {
    if (inside) return goOut();
    const prompt = window.pastagaInstall;
    if (!prompt) return false;
    // The browser accepts a prompt only once.
    window.pastagaInstall = null;
    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome !== "accepted") later();
      return true;
    } catch {
      return false;
    }
  }
  return { os, inside, suggest: !!os && suggest, later, install };
}
// Before joining a room from a link opened in another app: the seat would stay in that app.
export function OutsideFirst({ app, install }) {
  if (!app.inside) return null;
  return (
    <div className="outside">
      <p>
        Le jeu est ouvert dans une autre appli. Passe dans {browserOf(app.os)}{" "}
        <b>avant de rejoindre</b> : tu pourras l’installer.
      </p>
      <button type="button" className="btn gold" onClick={install}>
        <Compass /> Ouvrir dans {browserOf(app.os)}
      </button>
    </div>
  );
}
export function InstallCard({ app, install, close }) {
  return (
    <aside className="installcard" aria-label={app.inside ? "Changer de navigateur" : "Installer le jeu"}>
      <img src="/icon-192.png" width="52" height="52" alt="" />
      <div>
        <b>{app.inside ? `Passe dans ${browserOf(app.os)}` : "Installe le jeu"}</b>
        <small>{app.inside ? "Ici, le jeu ne peut pas s’installer." : "En plein écran, depuis ton écran d’accueil."}</small>
      </div>
      <button className="btn gold" onClick={install}>
        {app.inside ? "Ouvrir" : "Installer"}
      </button>
      <button className="round close" aria-label="Plus tard" onClick={close}>
        <X />
      </button>
    </aside>
  );
}
// The way out of the browser of another app, by its own menu.
function OutsideSteps({ os }) {
  const [said, setSaid] = useState("");
  async function take() {
    const link = location.href.split("#")[0];
    setSaid((await copy(link)) ? "Lien copié. Colle-le dans " + browserOf(os) + "." : link);
  }
  return (
    <>
      <p>
        Le jeu est ouvert dans une autre appli, comme Messenger : elle empêche
        de l’installer.
      </p>
      <ol className="installsteps">
        <li>
          <Ellipsis />
          <span>
            Ouvre le <b>menu</b> de cette appli, souvent <b>•••</b>.
          </span>
        </li>
        <li>
          <Compass />
          <span>
            Choisis <b>Ouvrir dans {os === "ios" ? "Safari" : "Chrome"}</b> ou{" "}
            <b>dans le navigateur</b>.
          </span>
        </li>
        <li>
          <Download />
          <span>
            Là-bas, touche <b>Installer</b> : le jeu te guide.
          </span>
        </li>
      </ol>
      <p className="note">
        Pas de menu ?{" "}
        <button type="button" className="link" onClick={take}>
          Copier le lien
        </button>
        <span role="status" className="saidlink">{said}</span>
      </p>
    </>
  );
}
export function InstallSteps({ os }) {
  if (insideApp()) return <OutsideSteps os={os} />;
  return (
    <>
      <ol className="installsteps">
        {os === "ios" ? (
          <>
            <li>
              <Share />
              <span>
                Touche <b>Partager</b> dans ton navigateur. S’il n’est pas
                visible, ouvre d’abord le menu <b>•••</b>.
              </span>
            </li>
            <li>
              <SquarePlus />
              <span>
                Choisis <b>Sur l’écran d’accueil</b>.
              </span>
            </li>
          </>
        ) : (
          <>
            <li>
              <EllipsisVertical />
              <span>
                Ouvre le <b>menu</b> de ton navigateur.
              </span>
            </li>
            <li>
              <Download />
              <span>
                Choisis <b>Installer l’application</b> ou{" "}
                <b>Ajouter à l’écran d’accueil</b>.
              </span>
            </li>
          </>
        )}
      </ol>
      <p className="note">
        Tu ne trouves pas ? Ouvre le jeu dans{" "}
        {os === "ios" ? "Safari" : "Chrome"}, puis recommence.
      </p>
    </>
  );
}
