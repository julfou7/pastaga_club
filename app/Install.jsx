"use client";
import { useEffect, useState } from "react";
import { Download, EllipsisVertical, Share, SquarePlus, X } from "lucide-react";
import { isInstalled, platform, shouldSuggest } from "../lib/install.mjs";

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
// `os` stays empty on a computer, in the installed game and until the page has loaded.
export function useInstall() {
  const [os, setOs] = useState(""),
    [suggest, setSuggest] = useState(false);
  useEffect(() => {
    const device = platform(navigator);
    if (device === "desktop" || isInstalled(window)) return;
    const refresh = () => {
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
  async function install() {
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
  return { os, suggest: !!os && suggest, later, install };
}
export function InstallCard({ install, close }) {
  return (
    <aside className="installcard" aria-label="Installer le jeu">
      <img src="/icon-192.png" width="52" height="52" alt="" />
      <div>
        <b>Installe le jeu</b>
        <small>En plein écran, depuis ton écran d’accueil.</small>
      </div>
      <button className="btn gold" onClick={install}>
        Installer
      </button>
      <button className="round close" aria-label="Plus tard" onClick={close}>
        <X />
      </button>
    </aside>
  );
}
export function InstallSteps({ os }) {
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
