"use client";
import { useId } from "react";
import { logo } from "../lib/obtus.mjs";

// The bags drawn flat for the menu, until they are modelled (docs/SACOCHES-3D.md).
const Logo = ({ y, wide, ink }) => {
  const scale = wide / logo.width;
  return <path d={logo.path} fillRule="evenodd" fill={ink} transform={`translate(${150 - wide / 2} ${y - (logo.height * scale) / 2}) scale(${scale})`} />;
};
const pouches = {
  "sac-decatlhong": { top: "#8b929c", front: "#5d646f", dark: "#343941", zip: "#c8f03c", trim: "#c8f03c", tab: true },
  "sac-toile": { top: "#e6d8b4", front: "#cdba8d", dark: "#94804f", zip: "#8c6a2a", trim: "#7a1c18", ink: "#7a1c18", handle: ["#8a5a30", "#4d2e14"] },
  "sac-concours": { top: "#3a3d45", front: "#22242a", dark: "#0e0f12", zip: "#ffcf1f", trim: "#ffcf1f", ink: "#ffcf1f", handle: ["#ffcf1f", "#6b5200"], stiff: true },
  "sac-cuir": { top: "#b9713a", front: "#8f4d22", dark: "#4e250d", zip: "#d9b45a", trim: "#5e2f12", ink: "#f0d9a8", handle: ["#7a3d18", "#35180a"], straps: true },
};
function Pouch({ id, top, front, dark, zip, trim, ink, handle, tab, stiff, straps }) {
  const r = stiff ? 20 : 34,
    sag = stiff ? 84 : 94,
    paint = (name) => `url(#${id}${name})`;
  return (
    <>
      <defs>
        <linearGradient id={id + "front"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={front} /><stop offset="1" stopColor={dark} /></linearGradient>
        <linearGradient id={id + "top"} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={front} /></linearGradient>
        <linearGradient id={id + "sides"}>
          <stop offset="0" stopOpacity="0.45" /><stop offset="0.14" stopOpacity="0" />
          <stop offset="0.8" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#fff" stopOpacity="0.22" />
        </linearGradient>
        <clipPath id={id + "shape"}><path d={`M${14 + r} 40H${286 - r}Q290 42 290 78V128Q288 158 ${286 - r} 160H${14 + r}Q12 158 10 128V78Q10 42 ${14 + r} 40Z`} /></clipPath>
      </defs>
      {tab && <path d="M8 96q-14 12 0 26" stroke={zip} strokeWidth="7" strokeLinecap="round" />}
      <g clipPath={paint("shape")}>
        <path d="M0 30H300V170H0Z" fill={paint("front")} />
        <path d={`M0 30H300V76Q150 ${sag} 0 76Z`} fill={paint("top")} />
        <path d={`M10 76Q150 ${sag} 290 76`} stroke={trim} strokeWidth="4" />
        <path d="M10 146Q150 153 290 146" stroke={trim} strokeWidth="3" opacity="0.75" />
        {straps && (
          <>
            <path d="M10 86Q150 104 290 86M10 138Q150 148 290 138" stroke={ink} strokeWidth="2" strokeDasharray="6 4" />
            <path d="M58 40h20v130H58zM222 40h20v130h-20z" fill={trim} />
            <path d="M60 104h16v20H60zM224 104h16v20h-16z" stroke={zip} strokeWidth="4" strokeLinejoin="round" />
          </>
        )}
        <path d="M0 30H300V170H0Z" fill={paint("sides")} />
      </g>
      <path d="M34 58Q150 66 266 58" stroke="#0006" strokeWidth="8" />
      <path d="M34 57Q150 65 266 57" stroke={zip} strokeWidth="5" strokeDasharray="3 1.6" />
      <path d="M250 58l16 7-3 12-8-2z" fill={zip} stroke="#0007" strokeWidth="1" />
      {ink ? <Logo y={117} wide={straps ? 84 : 98} ink={ink} /> : <text x="150" y="128" fill="#fff">DECATLHONG</text>}
      {handle && (
        <>
          <path d="M80 80C74 28 226 28 220 80" stroke={handle[1]} strokeWidth="15" strokeLinecap="round" />
          <path d="M80 76C74 24 226 24 220 76" stroke={handle[0]} strokeWidth="10" strokeLinecap="round" />
          <path d="M80 80h.1M220 80h.1" stroke="#d9b45a" strokeWidth="12" strokeLinecap="round" />
        </>
      )}
    </>
  );
}
// Three boules at the bottom of a football sock, and a knot.
function Sock({ id }) {
  return (
    <>
      <defs>
        <clipPath id={id + "shape"}><path d="M44 78C70 44 104 58 122 62C142 40 172 46 184 62C206 44 246 50 262 82C274 112 262 148 232 154C206 160 190 150 180 146C164 160 136 158 122 146C100 160 66 160 50 144C36 128 34 96 44 78Z" /></clipPath>
        <linearGradient id={id + "under"} x1="0" y1="0" x2="0" y2="1"><stop offset="0.45" stopOpacity="0" /><stop offset="0.95" stopOpacity="0.4" /></linearGradient>
        <pattern id={id + "rib"} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h1.6v5H0z" fill="#0002" /></pattern>
      </defs>
      <path d="M48 96C30 88 22 70 10 74C-2 80 6 96 14 100C2 106 0 124 12 126C26 126 34 116 48 112Z" fill="#e9e6da" stroke="#0004" strokeWidth="1" />
      <path d="M34 88C44 82 52 92 50 104C48 118 38 122 32 114C27 106 28 94 34 88Z" fill="#c9202b" />
      <g clipPath={`url(#${id}shape)`}>
        <path d="M20 30h260v140H20z" fill="#f4f1e6" />
        <path d="M84 30h16v140H84zM108 30h16v140h-16z" fill="#c9202b" />
        <path d="M240 30h60v140h-60z" fill="#2c2d33" />
        <path d="M20 30h260v140H20z" fill={`url(#${id}under)`} />
        <path d="M122 50Q112 104 122 160M184 50Q194 104 182 160" stroke="#0003" strokeWidth="8" />
        <path d="M20 30h260v140H20z" fill={`url(#${id}rib)`} />
      </g>
    </>
  );
}
export function Bag({ id }) {
  // The same bag may be on the page twice.
  const own = useId();
  return (
    <span className="bag">
      <svg viewBox="-6 30 312 136" aria-hidden="true">{pouches[id] ? <Pouch id={own} {...pouches[id]} /> : <Sock id={own} />}</svg>
    </span>
  );
}
