import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Confidentialité · Pastaga Club",
  description: "Ce que le jeu garde sur toi, pourquoi, et comment l’effacer.",
};
export default function Privacy() {
  return (
    <main className="privacy">
      <div>
        <Link href="/">Retour au jeu</Link>
        <h1>Confidentialité</h1>
        <p>
          Pastaga Club est un jeu entre amis, gratuit, sans publicité et sans outil de mesure d’audience extérieur.
          On y joue sans compte. Mis à jour le 30 décembre 2026.
        </p>
        <h2>Si tu connectes ton compte Google</h2>
        <p>
          Google nous donne un seul élément : un numéro qui désigne ton compte. Nous ne demandons
          ni ton adresse e-mail, ni ton nom, ni ta photo, et nous n’avons accès à rien d’autre. Ce
          numéro sert à te reconnaître sur tes appareils. Il n’est jamais montré aux autres
          joueurs.
        </p>
        <h2>Ce que le jeu garde en ligne</h2>
        <ul>
          <li>Avec un pseudo : le pseudo, l’apparence de ton personnage et ses gestes, tes choix de boules, de gravure, de rond, de cochonnet, de maillot et de sacoche, tes amis, tes invitations, ta dernière visite, ton
            dernier défi du jour et le résultat de tes parties en ligne finies : avec qui, contre qui,
            qui a gagné et quand.</li>
          <li>Avec un compte Google : son numéro, ton record et ta progression au tir de précision, ta
            progression et tes étoiles aux 100 défis, les défis du jour que tu as joués et si tu y as marqué, ton
            expérience, d’où vient ton niveau, tes statistiques de jeu, le nombre de parties jouées avec chacune de tes boules et les objets que tu as gagnés.</li>
          <li>
            Si tu actives les notifications : l’adresse que ton navigateur nous donne pour les
            recevoir.
          </li>
          <li>Pour chaque appareil connecté : l’empreinte d’un code secret qui te reconnaît.</li>
          <li>Pour une partie en ligne : les prénoms des joueurs, leur niveau, leurs statistiques, leurs boules, ce qui y est gravé et leur usure, leur maillot, leur sacoche, leur personnage, leurs gestes et le jeu,
            environ 8 heures. Un tournoi à deux en cours est gardé 30 jours après le dernier coup, puis effacé. Il l’est aussi
            quand un des deux joueurs l’abandonne ou supprime son pseudo. Les messages du chat ne sont pas enregistrés : ils passent d’un joueur à
            l’autre. Les endroits montrés sur le terrain à ses coéquipiers non plus.</li>
          <li>Pour régler le commentateur : combien de fois il a dit chaque phrase dans une partie, avec le jour et le
            type de partie. Ni prénom, ni pseudo, ni appareil, ni adresse : ces totaux ne disent pas qui jouait. Ils sont
            effacés après environ 90 jours. Rien n’est compté sur l’appareil d’un enfant.</li>
          <li>Pour régler la difficulté : ce qui se passe dans les parties en ligne et contre les ordis. Pour chaque boule, le
            lancer choisi, la distance, le rôle, la précision du geste, le résultat et le nombre de voix pour tirer ou
            pointer. Pour la partie, le terrain, le format, le score, la durée, téléphone, tablette ou ordinateur, si le son
            est coupé, la version du jeu et le jour. Pour comprendre les ralentissements, on compte aussi la famille
            du système (iOS, Android, ordinateur ou autre), les intervalles entre mises à jour du terrain par phase et
            palier graphique, les retours de la présentation et les pertes de contexte graphique. Aucune capture
            d’écran, vidéo ou référence précise de l’appareil. Ni prénom, ni pseudo, ni compte, ni message, ni adresse : ces chiffres ne
            disent pas qui jouait. Ils sont effacés après environ 90 jours. Rien n’est compté dans une partie où joue un
            enfant. Pour refuser, ces chiffres comme ceux du commentateur, ouvre <b>Mon profil</b> et décoche{" "}
            <b>Aider à régler le jeu</b>.</li>
          <li>Quand le jeu tombe en panne : le message d’erreur, l’endroit du code, la version du jeu et le jour. Ni prénom, ni
            pseudo, ni salon, ni adresse. Effacé après environ 30 jours. Rien ne part de l’appareil d’un enfant, ni si tu as
            décoché <b>Aider à régler le jeu</b>.</li>
          <li>Pour une partie du mode enfant sur deux appareils : ni prénom, ni niveau, ni statistiques. Pour vérifier
            que les deux appareils sont sur le même réseau, le jeu garde une empreinte de l’adresse internet de la
            maison, effacée de la partie dès que le deuxième appareil arrive, ou au bout d’environ 8 heures.</li>
        </ul>
        <p>Quand tu ouvres un salon en ligne, toute personne présente sur le site voit ton prénom ou ton
          pseudo, le format, le terrain et les places libres, et peut le rejoindre, jusqu’au lancement. Une partie du mode enfant n’est jamais montrée au public. Quand un
          adulte indique qu’un enfant joue sur son appareil, les autres voient seulement « L’enfant », et ni prénom,
          ni niveau, ni statistiques ne sont envoyés.</p>
        <p>Si tu as connecté ton compte Google, l’état de tes parties contre les ordis (boules, score, ton
          pseudo, ton niveau et tes boules) est gardé avec ton compte pour les reprendre ailleurs. Il est effacé dès que
          la partie est finie ou quittée ; le jeu ne retient alors que son numéro. Tout est supprimé au bout de 7 jours environ.</p>
        <p>Ta partie en cours t’est proposée sur chaque appareil relié à ton compte Google, et à
          personne d’autre.</p>
        <p>Dans un salon ou une partie en ligne, les autres joueurs peuvent ouvrir ton profil : ton
          niveau, tes boules, ton rond et tes statistiques. Ils voient aussi ton personnage et ses gestes.</p>
        <p>Tes amis voient ton pseudo, si tu reçois les notifications et ton résultat au défi du
          jour. Si tu as connecté ton compte Google, ils voient aussi ton niveau et tes statistiques.
          Rien n’est vendu.</p>
        <p>Un joueur que tu as rencontré en ligne voit combien de parties vous avez gagnées et perdues,
          l’un contre l’autre et ensemble. Les autres ne voient pas ce bilan.</p>
        <h2>Ce qui reste sur ton appareil</h2>
        <p>
          Ton prénom, tes réglages, tes records, ta progression au tir de précision, ta progression, tes étoiles et tes essais aux 100 défis, ton expérience, tes statistiques, les objets gagnés, tes boules, ce que tu y fais graver et les parties jouées avec, ton rond, ton maillot, ta sacoche, ton personnage, ses gestes, le défi du jour, ceux que tu as déjà joués, ce que le commentateur retient de tes dernières parties et le code secret de ton pseudo
          sont dans le stockage du navigateur. Le jeu ne pose pas de cookie publicitaire.
        </p>
        <h2>Qui traite ces données</h2>
        <p>
          Le jeu et sa base de données sont hébergés par Cloudflare. Google intervient quand tu
          connectes ton compte. Les notifications passent, chiffrées, par le service de ton
          navigateur (Google, Apple, Mozilla ou Microsoft).
        </p>
        <h2>Effacer tes données</h2>
        <p>
          Dans le jeu, ouvre <b>Mon profil</b>, puis touche <b>Supprimer mon compte</b> ou{" "}
          <b>Supprimer mon pseudo</b>. Pseudo, personnage, choix de boules et de matériel, amis, invitations, parties en cours, record, expérience, statistiques, défi, résultats en ligne et numéro de compte sont
          effacés tout de suite. Un pseudo inutilisé depuis un an peut aussi être effacé quand un
          autre joueur le demande.
        </p>
        <p>
          Tu peux aussi retirer Pastaga Club depuis les{" "}
          <a href="https://myaccount.google.com/connections">connexions de ton compte Google</a>.
          Dans l’Union européenne, tu peux demander à consulter, corriger ou effacer tes données,
          et saisir la <a href="https://www.cnil.fr">CNIL</a>.
        </p>
      </div>
    </main>
  );
}
