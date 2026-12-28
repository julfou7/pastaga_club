import { shirts } from "../lib/shirts.mjs";

// The back of the shirt, drawn flat. In the game, it has the colour of the team.
export function ShirtBack({ id, name }) {
  const { named } = shirts[id],
    long = name.length > 7;
  return (
    <svg className="shirtback" viewBox="0 0 120 120" aria-hidden="true" strokeLinejoin="round">
      <path d="M42 12L16 24L4 52L22 60L28 50V110H92V50L98 60L116 52L104 24L78 12C72 20 48 20 42 12Z" fill="#1467c4" stroke="#071c43" strokeWidth="4" />
      <path d="M42 12C48 20 72 20 78 12L74 9C68 14 52 14 46 9Z" fill="#fff6dd" stroke="#071c43" strokeWidth="3" />
      <path d="M8 44L25 51M112 44L95 51" stroke="#fff6dd" strokeWidth="4" />
      {named ? (
        <>
          <text x="60" y="46" textLength={long ? 54 : undefined} lengthAdjust="spacingAndGlyphs">{name.toUpperCase()}</text>
          <path d="M60 58L65 69L77 70L68 78L71 90L60 84L49 90L52 78L43 70L55 69Z" fill="#ffca1c" stroke="#071c43" strokeWidth="2.5" />
        </>
      ) : (
        <circle cx="60" cy="62" r="13" fill="none" stroke="#fff6dd" strokeWidth="4" />
      )}
    </svg>
  );
}
