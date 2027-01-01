"use client";
import { useEffect, useRef, useState } from "react";
import { Bell, BellOff, BellRing, Check, ChevronRight, Share2, UserRoundPlus, X } from "lucide-react";
import { joinStars, starsOf } from "../lib/cent.mjs";
import { answerOf, clientId, isInsideApp, signInURL } from "../lib/google.mjs";
import { isInstalled, platform } from "../lib/install.mjs";
import { daysOf, joinDays } from "../lib/defi.mjs";
import { isAhead } from "../lib/stats.mjs";
import { isRicher } from "../lib/skins.mjs";
import { isUsedMore } from "../lib/atelier.mjs";
import { cupText } from "../lib/tournoi.mjs";
import { Balance } from "./Presence";
import { InstallSteps } from "./Install";
import { useShare } from "./Share";

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
function write(key, value) {
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {}
}
const secretKey = "pc-friend", // proves who is playing on this device
  proofKey = "pc-google", // kept while the player is at Google
  fromKey = "pc-google-from", // screen to show when they come back
  bellKey = "pc-bell"; // address where this browser receives notifications
// Sent to a room, so that the online games of this player count in the records with the others.
export const friendSecret = () => read(secretKey);
const pause = 60000;
const newSecret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
async function ask(token, action, fields, options) {
  const res = await fetch("/api/amis", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    ...options,
    body: JSON.stringify({ ...fields, token, action }),
  });
  let body;
  try {
    body = await res.json();
  } catch {
    throw new Error("Connexion impossible. Réessaie.");
  }
  if (!res.ok) throw Object.assign(new Error(body.error), { status: res.status });
  return body;
}
// "install" on an iPhone outside the home screen, where Apple allows no notification and the
// installed game would not find a nickname without an account again.
function bellState() {
  if (platform(navigator) === "ios" && !isInstalled(window)) return "install";
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window))
    return "none";
  return Notification.permission;
}
async function subscribe(key) {
  await navigator.serviceWorker.register("/sw.js");
  const { pushManager } = await navigator.serviceWorker.ready;
  const options = { userVisibleOnly: true, applicationServerKey: key };
  try {
    return await pushManager.subscribe(options);
  } catch (e) {
    // The game changed its key: the old subscription is worth nothing.
    const old = await pushManager.getSubscription();
    if (!old) throw e;
    await old.unsubscribe();
    return pushManager.subscribe(options);
  }
}
// Challenges passed or stars that the other side does not have. A server from before them sends nothing.
const isFurther = ({ cent, etoiles }, { passed, stars }) => (cent ?? 0) > (passed ?? 0) || joinStars(etoiles, stars) !== starsOf(stars);
// `record`: best series of precision shooting on this device. `back(data)` runs when the player
// comes back from Google, with the screen they left, `found(record)` when the account knows a better
// one. `campaign` and `foundCampaign`: same thing for the levels passed, `hundred` and `foundHundred` for « Les 100 défis ». `days` and `foundDays`: same thing for the daily challenges played. `daily()` gives the finished challenge of the day, { n, points }, or null. `book` and
// `foundBook`: same as `record` and `found`, for the experience and the figures. `named(name)`
// gives the nickname. `perso()` gives the character of this device and what goes with it (lib/affaires.mjs), { perso, changed,
// affaires, moved }, `foundPerso(look)` and `foundAffaires(chosen)` take those of the account, and `giveWay()` gives up what this
// device changed. `settled()`: ends once the online game of this device is back on screen.
export function useFriends({ pop, playing, record, campaign, foundCampaign, hundred, foundHundred, days, foundDays, book, daily, perso, foundPerso, foundAffaires, giveWay, back, found, foundBook, named, settled }) {
  const [me, setMe] = useState(null),
    [bell, setBell] = useState(""),
    [busy, setBusy] = useState(false),
    // Signed in at Google, but the game needs an answer first: a nickname, or an agreement.
    [pending, setPending] = useState(null);
  const best = () => ({
    tir: record.current,
    campagne: campaign.current,
    cent: hundred.current.passed,
    etoiles: hundred.current.stars,
    jours: days.current,
    xp: book.current.xp,
    stats: book.current.stats,
    kept: book.current.kept,
    triplettes: book.current.triplettes,
  });
  const last = useRef(0),
    calm = useRef(true);
  useEffect(() => {
    calm.current = !playing;
  }, [playing]);
  function take(data) {
    setMe(data);
    named(data.name);
    // Changed on this device meanwhile: the account does not know yet, and hears of it next (`keepPerso`).
    if (data.perso && !perso().changed) foundPerso(data.perso);
    if (data.affaires && !perso().moved) foundAffaires(data.affaires);
    setBell(bellState());
    if (data.google && data.tir > record.current) found(data.tir);
    if (data.google && data.campagne > campaign.current) foundCampaign(data.campagne);
    if (data.google && isFurther(data, hundred.current)) foundHundred(data.cent, data.etoiles);
    if (data.google && joinDays(data.jours, days.current) !== days.current) foundDays(data.jours);
    if (data.google && (data.xp > book.current.xp || isAhead(data.stats, book.current.stats) || isRicher(data.kept, book.current.kept) || isUsedMore(data.triplettes, book.current.triplettes)))
      foundBook(data);
    return data;
  }
  function forget() {
    write(secretKey, null);
    write(bellKey, null);
    setMe(null);
  }
  async function refresh() {
    const token = read(secretKey);
    setBell(bellState());
    if (!token || Date.now() - last.current < pause) return;
    last.current = Date.now();
    try {
      const data = await sync(token, await tell(token));
      // Browsers renew their address from time to time, without telling anyone.
      if (read(bellKey) && bellState() === "granted") {
        const sub = await subscribe(data.key);
        if (!data.bell || sub.endpoint !== read(bellKey)) await keepBell(token, sub);
      }
    } catch (e) {
      if (e.status === 404) forget();
    }
  }
  // Asks for the list, with the character of this device and what goes with it.
  async function tell(token) {
    const sent = perso(),
      data = take(await ask(token, "list", sent));
    // Changed again in the meantime: the latest one still has to go.
    if (sent.changed && data.perso && JSON.stringify(perso().perso) === JSON.stringify(sent.perso)) foundPerso(data.perso);
    if (sent.moved && data.affaires && JSON.stringify(perso().affaires) === JSON.stringify(sent.affaires)) foundAffaires(data.affaires);
    return data;
  }
  // What was played without network, or before the nickname.
  async function sync(token, data) {
    const { xp, stats, kept, triplettes } = book.current;
    if (data.google && (record.current > data.tir || campaign.current > data.campagne || isFurther({ cent: hundred.current.passed, etoiles: hundred.current.stars }, { passed: data.cent, stars: data.etoiles }) || joinDays(data.jours, days.current) !== daysOf(data.jours) || xp > data.xp || isAhead(stats, data.stats) || isRicher(kept, data.kept) || isUsedMore(triplettes, data.triplettes)))
      data = take(await ask(token, "record", best()));
    const today = daily();
    if (today && data.defi === null) data = take(await ask(token, "defi", today));
    return data;
  }
  async function keepBell(token, sub) {
    take(await ask(token, "bell", { subscription: sub.toJSON() }));
    write(bellKey, sub.endpoint);
  }
  // Google sent the player back to the game, with its answer in the address.
  async function comeBack() {
    // A game finished meanwhile on another device is already in the figures of the account. Counted here
    // first, it gives the same total. After them, it would count twice.
    await settled();
    const answer = answerOf(location.hash);
    if (!answer) return refresh();
    history.replaceState(null, "", location.pathname + location.search);
    const proof = read(proofKey);
    write(proofKey, null);
    if (proof && answer.credential) await signIn({ credential: answer.credential, proof });
    else {
      if (answer.error !== "access_denied") pop("La connexion avec Google n’a pas marché. Réessaie.");
      refresh();
    }
  }
  const signIn = (pass) =>
    run(async (known) => {
      const token = known ?? newSecret();
      let data;
      try {
        data = await ask(token, "google", { ...pass, ...best(), perso: perso().perso, affaires: perso().affaires });
      } catch (e) {
        // The pass is worth nothing any more: start again from Google.
        if (e.status === 401) setPending(null);
        throw e;
      }
      if (data.ask) setPending({ ...pass, ...data });
      else {
        write(secretKey, token);
        last.current = Date.now();
        setPending(null);
        // The account had its own before this device: what was tried here meanwhile must not replace it.
        if (data.joined) giveWay();
        take(data);
        pop("Compte Google connecté !");
        sync(token, data).catch(() => {});
      }
      back(data, read(fromKey));
      return data;
    });
  useEffect(() => {
    const first = setTimeout(comeBack);
    const visible = () => !document.hidden && calm.current && refresh();
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", visible);
    };
  }, []);
  async function quiet() {
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      await (await reg?.pushManager?.getSubscription())?.unsubscribe();
    } catch {}
  }
  // Every action answers with the whole list. Returns it, or null after telling what went wrong.
  async function run(work) {
    if (busy) return null;
    setBusy(true);
    try {
      return await work(read(secretKey));
    } catch (e) {
      if (e.status === 404 && !me) forget();
      pop(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  }
  const act = (action, fields) =>
    run(async (token) => {
      const data = take(await ask(token, action, fields));
      if (data.notice) pop(data.notice);
      return data;
    });
  return {
    me,
    bell,
    busy,
    act,
    pending,
    google: !!clientId,
    // Leaves the game for Google, which sends the player back.
    connect: (from) =>
      run(async () => {
        if (isInsideApp(navigator.userAgent, isInstalled(window)))
          throw new Error(
            `Google bloque la connexion ici. Ouvre le jeu dans ${platform(navigator) === "ios" ? "Safari" : "Chrome"}.`,
          );
        const proof = newSecret();
        write(proofKey, proof);
        write(fromKey, from);
        location.assign(await signInURL(location.origin, proof));
      }),
    choose: (name) => signIn({ credential: pending.credential, proof: pending.proof, name }),
    merge: () => signIn({ credential: pending.credential, proof: pending.proof, merge: true }),
    cancel: () => setPending(null),
    leave: () =>
      run(async (token) => {
        await ask(token, "leave");
        await quiet();
        forget();
        pop("Compte déconnecté de cet appareil.");
      }),
    // A new record of precision shooting, or experience won. Nothing to say if it fails: the next
    // opening sends it.
    async keepRecord() {
      if (!me?.google) return;
      try {
        take(await ask(read(secretKey), "record", best()));
      } catch {}
    },
    refresh,
    // Right after something changed on the server.
    renew() {
      last.current = 0;
      return refresh();
    },
    // « Mon joueur » was changed. Nothing to say if it fails: the next opening sends it.
    async keepPerso() {
      const token = read(secretKey);
      if (!token) return;
      try {
        await tell(token);
      } catch {}
    },
    // The attempt of the day is over: the friends may know, and their points can show.
    async keepDefi(result) {
      if (!me) return;
      try {
        take(await ask(read(secretKey), "defi", result));
      } catch {}
    },
    // From a notification: the game has just opened, or what it knows is older than the room.
    async known() {
      const token = read(secretKey);
      if (!token) return me;
      try {
        return await ask(token, "list");
      } catch {
        return me;
      }
    },
    invite: me?.invites[0],
    // A game against computers, kept on the account: `solo` with its state or null, `open` to get it back. The caller
    // deals with the errors.
    solo: (action, fields, options) => ask(read(secretKey), action, fields, options),
    news: !!me && me.requests.length > 0,
    create: (name) =>
      run(async () => {
        const token = newSecret();
        const data = await ask(token, "create", { name, perso: perso().perso, affaires: perso().affaires });
        write(secretKey, token);
        take(data);
        sync(token, data).catch(() => {});
        return data;
      }),
    remove: () =>
      run(async (token) => {
        await ask(token, "delete");
        forget();
        return true;
      }),
    // Called from a tap: browsers refuse to ask otherwise.
    ring: () =>
      run(async (token) => {
        const answer = await Notification.requestPermission();
        setBell(answer);
        if (answer !== "granted") return null;
        let sub;
        try {
          sub = await subscribe(me.key);
        } catch {
          throw new Error("Ce navigateur n’arrive pas à activer les notifs.");
        }
        await keepBell(token, sub);
        pop("Notifs activées !");
      }),
    silence: () =>
      run(async (token) => {
        take(await ask(token, "bell"));
        write(bellKey, null);
        await quiet();
      }),
    // An invitation that was answered or closed. Nothing to say if it fails.
    async seen(code) {
      const token = read(secretKey);
      if (!token) return;
      setMe((m) => m && { ...m, invites: m.invites.filter((i) => i.code !== code) });
      try {
        take(await ask(token, "seen", { code }));
      } catch {}
    },
  };
}
export function InviteCard({ invite, busy, join, close }) {
  return (
    <aside className="installcard" aria-label="Invitation d’un ami">
      <img src="/icon-192.png" width="52" height="52" alt="" />
      <div>
        <b>{invite.name} t’attend !</b>
        <small>{invite.game}</small>
      </div>
      <button className="btn gold" disabled={busy} onClick={join}>
        Rejoindre
      </button>
      <button className="round close" aria-label="Ignorer l’invitation" onClick={close}>
        <X />
      </button>
    </aside>
  );
}
// The games this player left on another device or in a closed tab (offersOf in lib/solos.mjs).
export function BackList({ games, busy, resume }) {
  return (
    <ul className="backlist">
      {games.map((one) => (
        <li key={one.code ?? one.id}>
          <span>
            <b>{one.cup !== undefined ? (one.waiting ? "Ton tournoi t’attend !" : `${cupText(one.cup)} du tournoi`) : one.waiting ? "Ton salon t’attend !" : one.code ? "Ta partie en ligne t’attend !" : "Ta partie t’attend !"}</b>
            <small>{one.game}</small>
          </span>
          <button type="button" className="btn gold" disabled={busy} onClick={() => resume(one)}>
            Reprendre
          </button>
        </li>
      ))}
    </ul>
  );
}
export function BackCard({ games, busy, resume, close }) {
  return (
    <aside className="installcard backcard" aria-label="Tes parties en cours">
      <BackList games={games} busy={busy} resume={resume} />
      <button className="round close" aria-label="Masquer tes parties en cours" onClick={close}>
        <X />
      </button>
    </aside>
  );
}
// In a room with a free place: one tap to call a friend.
export function FriendInvites({ friends, room, open }) {
  const [sent, setSent] = useState([]);
  const { me, act, busy } = friends;
  if (!me?.friends.length)
    return (
      <button className="link callfriend" onClick={open}>
        <BellRing />
        Inviter un ami par notification
      </button>
    );
  const here = room.game.players.map((p) => p?.name);
  return (
    <div className="callfriends" role="group" aria-label="Inviter un ami par notification">
      {me.friends
        .filter((f) => !here.includes(f.name))
        .map(({ name, bell }) => {
          const done = sent.includes(name);
          return (
            <button
              key={name}
              className={"friend " + (done ? "done" : "")}
              disabled={busy || done}
              aria-label={done ? name + ", invitation envoyée" : "Inviter " + name}
              onClick={async () => {
                if (await act("invite", { name, code: room.code, seat: room.token }))
                  setSent([...sent, name]);
              }}
            >
              {done ? <Check /> : bell ? <BellRing /> : <UserRoundPlus />}
              {name}
            </button>
          );
        })}
    </div>
  );
}
// In a room with a free place: the player may close the game, a notification calls them back when someone comes.
export function ArrivalBell({ friends }) {
  const { me, bell, busy, ring } = friends;
  if (!me || !["default", "granted"].includes(bell)) return null;
  if (me.bell && bell === "granted")
    return <p className="note">Tu peux fermer le jeu : une notif te prévient quand quelqu’un arrive.</p>;
  return (
    <button type="button" className="link callfriend" disabled={busy} onClick={ring}>
      <Bell />
      Me prévenir quand quelqu’un arrive
    </button>
  );
}
// Colours and words asked by Google for its button.
function GoogleButton({ friends, from = "friends" }) {
  return (
    <button type="button" className="googlebtn" disabled={friends.busy} onClick={() => friends.connect(from)}>
      <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      Continuer avec Google
    </button>
  );
}
const Privacy = () => (
  <a href="/confidentialite" target="_blank" rel="noreferrer">
    Confidentialité
  </a>
);
// In the profile: the Google account, and the way to erase everything.
export function Account({ friends }) {
  const { me, busy, google, leave, remove } = friends,
    [leaving, setLeaving] = useState(false);
  return (
    <div className="account">
      {me?.google ? (
        <div className="friendrow">
          <b>Compte Google connecté</b>
          <button className="link" disabled={busy} onClick={leave}>
            Se déconnecter
          </button>
        </div>
      ) : (
        google && (
          <>
            <GoogleButton friends={friends} from="profile" />
            <p className="note">
              Pour retrouver ton profil et tes amis sur tous tes appareils. Sans
              compte, ils restent sur celui-ci. <Privacy />
            </p>
          </>
        )
      )}
      {!me ? null : leaving ? (
        <p className="note">
          {me.google
            ? "Ton compte Pastaga Club sera effacé sur tous tes appareils : pseudo, amis, record, niveau et stats en ligne. Ton compte Google ne change pas. "
            : "Ton pseudo et ta liste d’amis seront effacés. "}
          <button
            className="link"
            disabled={busy}
            onClick={async () => {
              if (await remove()) setLeaving(false);
            }}
          >
            Supprimer
          </button>{" "}
          <button className="link" onClick={() => setLeaving(false)}>
            Garder
          </button>
        </p>
      ) : (
        <button className="link" onClick={() => setLeaving(true)}>
          {me.google ? "Supprimer mon compte" : "Supprimer mon pseudo"}
        </button>
      )}
    </div>
  );
}
// The nickname of this device meets an account that already has one.
function Merge({ friends }) {
  const { pending, busy, merge, cancel } = friends;
  return (
    <div className="friends">
      <p>
        Ton compte Google a déjà un pseudo : <b>{pending.name}</b>. Tu le
        retrouves ici, et les amis de <b>{pending.lost}</b> le rejoignent.
      </p>
      <p className="note">
        Le pseudo {pending.lost} sera supprimé. Tes amis te verront sous le nom
        de {pending.name}.
      </p>
      <button className="btn gold" disabled={busy} onClick={merge}>
        <Check />
        Continuer avec {pending.name}
      </button>
      <button className="link" onClick={cancel}>
        Annuler
      </button>
    </div>
  );
}
function BellSwitch({ friends }) {
  const { me, bell, busy, ring, silence } = friends;
  if (bell === "install")
    return (
      <p className="note">
        <BellOff /> Sur iPhone et iPad, les notifs arrivent seulement dans le
        jeu installé sur l’écran d’accueil. Installe-le et connecte le même
        compte Google.
      </p>
    );
  if (bell === "none")
    return (
      <p className="note">
        <BellOff /> Ce navigateur ne reçoit pas les notifs. Les invitations
        s’affichent à l’ouverture du jeu.
      </p>
    );
  if (bell === "denied")
    return (
      <p className="note">
        <BellOff /> Les notifs sont bloquées. Autorise-les pour ce site dans les
        réglages de ton navigateur ou de ton téléphone.
      </p>
    );
  if (me.bell && bell === "granted")
    return (
      <div className="friendrow">
        <Bell />
        <b>Notifs activées</b>
        <button className="link" disabled={busy} onClick={silence}>
          Couper
        </button>
      </div>
    );
  return (
    <button className="btn gold" disabled={busy} onClick={ring}>
      <BellRing />
      Recevoir les invitations
    </button>
  );
}
export function Friends({ friends, name, pop, see }) {
  const { me, bell, busy, act, create, pending, google, choose, cancel } = friends;
  // Name carried by a friend's link.
  const [wanted, setWanted] = useState(
    () => new URL(location.href).searchParams.get("ami")?.slice(0, 16) ?? "",
  );
  const [nick, setNick] = useState(name);
  const [send, shareList] = useShare(pop);
  if (pending?.ask === "merge") return <Merge friends={friends} />;
  const naming = pending?.ask === "name";
  if (bell === "install" && !me && !naming)
    return (
      <div className="friends">
        <p>
          Sur iPhone et iPad, les invitations arrivent seulement dans le jeu
          installé. Installe-le, puis ouvre-le et touche <b>Multi</b>, puis <b>Amis</b>
          {wanted && (
            <>
              {" "}
              pour ajouter <b>{wanted}</b>
            </>
          )}
          .
        </p>
        <InstallSteps os="ios" />
        {google && (
          <div className="account">
            <GoogleButton friends={friends} />
            <p className="note">
              Pour jouer ici avec ton pseudo et tes amis. <Privacy />
            </p>
          </div>
        )}
      </div>
    );
  if (!me)
    return (
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await (naming ? choose(nick) : create(nick));
        }}
      >
        {google && !naming && (
          <div className="account">
            <GoogleButton friends={friends} />
            <p className="note">
              Le même pseudo, les mêmes amis et ton record de tir sur tous tes
              appareils. <Privacy />
            </p>
            <p className="or">ou sans compte</p>
          </div>
        )}
        <label className="label">
          Ton pseudo
          <input
            maxLength={16}
            minLength={2}
            required
            autoComplete="nickname"
            value={nick}
            placeholder="Marcel"
            onChange={(e) => setNick(e.target.value)}
          />
        </label>
        <p className="note">
          {naming
            ? "Il est unique : tes amis te trouvent avec. Il suit ton compte Google sur tous tes appareils."
            : "Il est unique : tes amis te trouvent avec. Pas d’e-mail ni de mot de passe, il est lié à cet appareil. Si tu changes d’appareil ou effaces les données du navigateur, il faudra en choisir un autre."}
        </p>
        <button className="btn gold" disabled={busy} type="submit">
          <Check />
          Choisir ce pseudo
        </button>
        {naming && (
          <button className="link" type="button" onClick={cancel}>
            Annuler
          </button>
        )}
      </form>
    );
  const shareName = () =>
    send(
      {
        title: "Pastaga Club",
        text: `Ajoute-moi sur Pastaga Club, mon pseudo est ${me.name}`,
        url: location.origin + "/?ami=" + encodeURIComponent(me.name),
      },
      "Lien copié, envoie-le à ton ami !",
    );
  return (
    <div className="friends">
      <div className="friendrow">
        <span>
          Ton pseudo : <b>{me.name}</b>
        </span>
        <button className="link" onClick={shareName}>
          <Share2 />
          Partager
        </button>
        {shareList}
      </div>
      <BellSwitch friends={friends} />
      {me.requests.map((name) => (
        <div key={name} className="friendrow request">
          <span>
            <b>{name}</b> veut t’ajouter
          </span>
          <button
            className="btn gold compact"
            disabled={busy}
            onClick={() => act("accept", { name })}
          >
            Accepter
          </button>
          <button
            className="remove"
            aria-label={"Refuser " + name}
            disabled={busy}
            onClick={() => act("refuse", { name })}
          >
            <X />
          </button>
        </div>
      ))}
      <form
        className="addfriend"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await act("add", { name: wanted })) setWanted("");
        }}
      >
        <label className="label">
          Ajouter un ami
          <input
            maxLength={16}
            required
            autoComplete="off"
            value={wanted}
            placeholder="Son pseudo"
            onChange={(e) => setWanted(e.target.value)}
          />
        </label>
        <button className="btn gold compact" disabled={busy} type="submit">
          Ajouter
        </button>
      </form>
      {me.friends.length + me.waiting.length > 0 ? (
        <ul>
          {me.friends.map((f) => (
            <li key={f.name} className="friendrow">
              <button className="seefriend" aria-label={"Voir le profil de " + f.name} onClick={() => see(f)}>
                {f.name}
                <Balance stats={f.stats} />
                <ChevronRight />
              </button>
              <small>{f.bell ? "Reçoit les notifs" : "Sans notifs"}</small>
              <button
                className="remove"
                aria-label={"Retirer " + f.name}
                disabled={busy}
                onClick={() => act("remove", { name: f.name })}
              >
                <X />
              </button>
            </li>
          ))}
          {me.waiting.map((name) => (
            <li key={name} className="friendrow">
              <b>{name}</b>
              <small>Demande envoyée</small>
            </li>
          ))}
        </ul>
      ) : (
        <p className="note">
          Ajoute un ami, attends qu’il accepte, puis invite-le depuis ton salon.
        </p>
      )}
    </div>
  );
}
