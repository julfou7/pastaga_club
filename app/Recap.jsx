import { useEffect, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { inWords, recapOf } from "../lib/recap.mjs";
import { postcard, size } from "../lib/postcard.js";

const canShare = (file) => {
  try {
    return !!navigator.canShare?.({ files: [file] });
  } catch {
    return false;
  }
};
// The picture is ready before the player shares it: a phone only opens its share sheet right after a tap.
export function Recap({ g, close }) {
  const [recap] = useState(() => recapOf(g)),
    [made, setMade] = useState(null), // { file, url }
    [trouble, setTrouble] = useState("");
  useEffect(() => {
    let url, gone;
    postcard(recap, location.host).then(
      (file) => {
        if (gone) return;
        url = URL.createObjectURL(file);
        setMade({ file, url });
      },
      () => gone || setTrouble("L’image n’a pas pu être créée."),
    );
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [recap]);
  async function share() {
    try {
      await navigator.share({ files: [made.file] });
    } catch (e) {
      if (e.name !== "AbortError") setTrouble("Le partage n’a pas marché. Télécharge l’image pour l’envoyer.");
    }
  }
  const sharing = made && canShare(made.file);
  return (
    <div className="veil" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Résumé de la partie" className="panel small recap">
        <button className="round close" aria-label="Fermer" onClick={close}>
          <X />
        </button>
        <h2>Le résumé</h2>
        {made ? (
          <img src={made.url} alt={inWords(recap)} {...size} />
        ) : (
          !trouble && <div className="recapwait" role="status">L’image se prépare…</div>
        )}
        {trouble && <p role="alert">{trouble}</p>}
        {sharing && (
          <button className="btn gold" onClick={share}>
            <Share2 /> Partager
          </button>
        )}
        {made && (
          <a className={sharing ? "link" : "btn gold"} href={made.url} download={made.file.name}>
            {!sharing && <Download />} Télécharger l’image
          </a>
        )}
      </div>
    </div>
  );
}
