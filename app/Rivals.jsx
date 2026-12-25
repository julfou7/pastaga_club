import { Swords } from "lucide-react";
import { Tiles } from "./Profile";

const Score = ({ of: [won, lost] }) =>
  won + lost ? (
    <span className="balance">
      <b>{won}</b> - <i>{lost}</i>
    </span>
  ) : (
    "–"
  );
// On the profile of someone else: what happened between the two of you, online. `rival` is null when
// one of the two has no nickname, by which the server knows them.
export function Rivalry({ rival, name }) {
  const met = rival && Object.values(rival).some(([won, lost]) => won + lost);
  return (
    <section className="prep-section">
      <h3>
        <Swords />
        Toi et {name}
      </h3>
      {met ? (
        <>
          <Tiles
            list={[
              ["Tête-à-tête", <Score key="duel" of={rival.duel} />],
              ["Contre", <Score key="against" of={rival.against} />],
              ["Ensemble", <Score key="together" of={rival.together} />],
            ]}
          />
          <p className="note">Parties en ligne gagnées, puis perdues. « Contre » et « Ensemble » : en équipe.</p>
        </>
      ) : (
        <p className="note">
          {rival
            ? "Pas encore de partie finie en ligne, ni l’un contre l’autre, ni ensemble."
            : "Pour compter vos parties, il faut un pseudo chacun. Il se choisit dans « Amis »."}
        </p>
      )}
    </section>
  );
}
// One against one, in the room and on the result.
export function FaceOff({ g, me, rivals }) {
  const other = g.players[1 - me],
    [won, lost] = rivals?.[1 - me]?.duel ?? [0, 0];
  if (!other || other.bot || !(won + lost)) return null;
  return (
    <p className="faceoff">
      Face-à-face : toi{" "}
      <span className="balance">
        <b>{won}</b> - <i>{lost}</i>
      </span>{" "}
      {other.name}
    </p>
  );
}
