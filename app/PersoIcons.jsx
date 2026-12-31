import { placements, partners } from "../lib/sponsors.mjs";
import { crests, numberOf } from "../lib/flocage.mjs";
// The small drawings of the menu « Mon joueur »: one for each option. Flat on purpose, they only name what the 3D shows.
import { useId } from "react";
import { waysOf } from "../lib/garde-robe.mjs";
import { lips } from "../lib/beards.mjs";
import { eyesOf, groups } from "../lib/perso.mjs";
import { shoes as shoeModels, socks as sockModels, tinted } from "../lib/garde-robe-pieds.mjs";

const ink = "#071c43",
  line = { stroke: ink, strokeWidth: 2.2, strokeLinejoin: "round", strokeLinecap: "round" },
  thin = { ...line, strokeWidth: 1.7, fill: "none" },
  colour = (look, group) => groups[group].options[look[group]].color,
  dark = "#0003";
const P = (props) => <path {...line} {...props} />;

// ---- The head, 64 wide: the face goes from 17 to 47, and from 15 to 53.
const faces = {
  ovale: "M32 14C43 14 48 22 48 32C48 44 40 53 32 53C24 53 16 44 16 32C16 22 21 14 32 14Z",
  ronde: "M32 15C44 15 50 24 50 34C50 45 42 52 32 52C22 52 14 45 14 34C14 24 20 15 32 15Z",
  carree: "M32 14C43 14 48 19 48 30L47 43C46 49 40 53 32 53C24 53 18 49 17 43L16 30C16 19 21 14 32 14Z",
  longue: "M32 11C42 11 46 20 46 31C46 46 39 57 32 57C25 57 18 46 18 31C18 20 22 11 32 11Z",
  coeur: "M32 14C45 14 50 22 49 31C47 43 37 54 32 54C27 54 17 43 15 31C14 22 19 14 32 14Z",
  rectangle: "M32 11C43 11 46.500 16 46.500 28L46.500 45C46 53 40 57 32 57C24 57 18 53 17.500 45L17.500 28C17.500 16 21 11 32 11Z",
  losange: "M32 13C39 13 43 18 46 26L50 34C49 42 38 55 32 55C26 55 15 42 14 34L18 26C21 18 25 13 32 13Z",
};
// The chin, over the face.
const chins = {
  fin: "M20 45C24 50 28 56 32 57C36 56 40 50 44 45",
  large: "M18 43C18 51 22 56.500 27 56.500L37 56.500C42 56.500 46 51 46 43",
  fendu: "M19 44C21 51 26 55 32 55C38 55 43 51 45 44",
  galoche: "M19 43C20 50 23 53 25 55C27 61 37 61 39 55C41 53 44 50 45 43",
};
const crop = "M15 33C12 17 21 9 33 9C45 9 52 18 49 33C47 29 46 26 44 23C36 25 27 24 22 21C19 25 17 28 15 33Z";
const hairs = {
  court: { front: crop },
  degrade: { front: "M19 27C16 16 23 8 33 8C43 8 48 16 45 27C44 23 42 21 40 20C34 22 27 21 23 20C21 22 20 24 19 27Z", mark: "M16.500 31L17.500 25M47.500 31L46.500 25" },
  militaire: { front: "M18 25L18 16L22 11L42 11L46 16L46 25C44 21 42 20 40 19.500L24 19.500C22 20 20 21 18 25Z", mark: "M16.500 31L17.500 25M47.500 31L46.500 25" },
  zero: { front: "M17 29C15 18 23 13.500 32 13.500C41 13.500 49 18 47 29C45 22 40 19 32 19C24 19 19 22 17 29Z", soft: true },
  calvitie: { front: "M16 33C12 21 17 13 23 11C21 15 22 18 19 23C18 26 17 29 16 33ZM48 33C52 21 47 13 41 11C43 15 42 18 45 23C46 26 47 29 48 33ZM27 11C30 9 34 9 37 11C35 14 34 15 32 15C30 15 29 14 27 11Z" },
  rase: { front: "M16 31C14 18 22 12.500 32 12.500C42 12.500 50 18 48 31C46 26 45 23 42 21C35 19 29 19 22 21C19 23 18 26 16 31Z", soft: true },
  brosse: { front: "M16 31L15 17L19 19L20 10L25 14L28 7L32 12L37 7L39 14L45 10L45 19L49 17L48 31C46 26 45 24 43 22C36 21 28 21 21 22C19 24 18 27 16 31Z" },
  raie: { front: "M15 33C12 18 20 9 32 9C45 9 51 18 49 33C47 28 46 24 44 21C36 22 28 20 23 14C23 20 19 27 15 33Z" },
  banane: { front: "M16 32C13 24 15 19 18 17C15 7 28 3 38 6C49 8 51 19 48 32C46 28 45 24 43 21C36 24 25 23 21 20C19 23 18 27 16 32Z", mark: "M22 16C28 18 38 17 43 12" },
  boucles: { front: "M16 33C10 31 11 25 14 23C11 17 16 12 20 13C22 7 29 6 32 9C36 5 43 8 44 13C50 12 53 18 50 23C54 26 53 31 48 33C48 28 46 25 43 24C40 26 37 25 35 23C32 26 28 25 26 23C23 26 20 25 19 26C17 28 17 30 16 33Z", mark: "M20 18C22 16 25 17 24 20M32 14C35 13 37 15 35 18M42 18C44 17 46 19 45 21" },
  afro: { back: "M32 2C50 2 59 15 57 28C56 38 50 42 46 42L18 42C14 42 8 38 7 28C5 15 14 2 32 2Z", front: "M16 31C15 20 23 17 32 17C41 17 49 20 48 31C46 26 43 23 40 23C35 21 29 21 24 23C21 23 18 26 16 31Z", edge: false },
  locks: { back: "M17 18L11 44L15 46L14 50L20 50L20 40L44 40L44 50L50 50L49 46L53 44L47 18Z", front: crop, mark: "M24 11L22 20M30 10L30 22M36 10L37 22M42 12L43 21M14 34L13 46M50 34L51 46" },
  mulet: { back: "M17 24L13 50C15 55 20 56 22 54L42 54C44 56 49 55 51 50L47 24Z", front: crop },
  rockeur: { front: "M16 31C15 26 15 23 17 20C10 17 9 8 15 3C22 -2 43 -2 49 3C55 8 54 17 47 20C49 23 49 26 48 31C46 27 45 24 43 22C36 20 28 20 21 22C19 24 18 27 16 31Z", mark: "M20 17C17 12 18 8 21 5M27 17C25 12 26 7 28 4M36 17C38 12 38 7 36 4M44 17C47 12 46 8 43 5" },
  gomine: { front: "M16 32C13 18 21 10 32 10C43 10 51 18 48 32C46 25 42 19 32 18C22 19 18 25 16 32Z", mark: "M24 18C25 15 27 13 29 12M32 17L32 12M40 18C39 15 37 13 35 12" },
  rideau: { front: "M32 14C27 20 20 24 17 35C10 33 11 8 31 8L33 8C53 8 54 33 47 35C44 24 37 20 32 14Z", mark: "M32 8L32 14M24 14C20 18 17 22 16 27M40 14C44 18 47 22 48 27" },
  frisettes: { back: "M32 2C43 1 56 8 55 22C58 30 55 38 50 40L14 40C9 38 6 30 9 22C8 8 21 1 32 2Z", front: "M16 34C12 28 13 22 17 20C22 13 42 13 47 20C51 22 52 28 48 34C46 32 47 28 44 27C42 31 38 30 37 26C34 30 30 30 28 26C26 31 22 31 20 27C17 28 18 32 16 34Z", mark: "M18 12C21 9 25 11 23 15M31 8C35 6 38 9 35 12M43 12C47 11 48 15 45 17M12 27C14 25 16 27 15 30M52 27C50 25 48 27 49 30" },
  crete: { back: "M22 20L17 11L23 12L20 2L27 6L28 -2L32 4L36 -2L37 6L44 2L41 12L47 11L42 20Z", front: "M24 20L25 8L29 12L32 3L35 12L39 8L40 20C35 18 29 18 24 20Z" },
  bol: { front: "M10 30C8 14 19 6 32 6C45 6 56 14 54 30C47 27 17 27 10 30Z", mark: "M18 25L19 16M25 24L26 13M32 24L32 12M39 24L38 13M46 25L45 16" },
  ebouriffe: { back: "M32 5C50 5 54 19 53 30L57 44L51 43L53 54L46 50L43 56L38 49L26 49L21 56L18 50L11 54L13 43L7 44L11 30C10 19 14 5 32 5Z", front: "M14 38C11 18 21 8 32 8C43 8 53 18 50 38C48 32 45 29 45 25C40 25 36 21 33 14C29 21 25 25 19 25C19 29 16 32 14 38Z" },
  nattes: { back: "M18 30L15 50L19 53L22 46L42 46L45 53L49 50L46 30Z", front: "M16 32C13 18 21 10 32 10C43 10 51 18 48 32C46 25 42 20 32 19C22 20 18 25 16 32Z", mark: "M21 21C21 16 24 13 26 12M26.500 19C27 15 28 12 29.500 11M32 18.500L32 10.500M37.500 19C37 15 36 12 34.500 11M43 21C43 16 40 13 38 12" },
  garconne: { front: "M13 38C10 16 20 7 32 7C45 7 54 16 51 38L47 32L46 25L41 29L39 23L34 29L30 23L26 29L23 24L18 31L17 34Z", mark: "M27 13L25 19M35 12L36 19" },
  frange: { back: "M32 7C49 7 54 19 53 32L54 49C49 51 45 50 42 48L22 48C19 50 15 51 10 49L11 32C10 19 15 7 32 7Z", front: "M12 30C11 15 20 8 32 8C44 8 53 15 52 30C46 28 18 28 12 30Z", mark: "M19 25L20 17M26 24.500L26.500 15M32 24.500L32 14M38 24.500L37.500 15M45 25L44 17" },
  ondulee: { back: "M32 5C50 5 54 17 53 26C58 31 54 37 57 42C60 48 55 52 56 58C50 62 45 60 42 58L22 58C19 60 14 62 8 58C9 52 4 48 7 42C10 37 6 31 11 26C10 17 14 5 32 5Z", front: "M15 36C11 18 20 8 32 8C44 8 53 18 49 36C47 30 49 27 44 24C39 23 35 19 32 14C29 19 25 23 20 24C15 27 17 30 15 36Z", mark: "M11 36C14 40 10 45 13 50M53 36C50 40 54 45 51 50" },
  pompons: { back: "M15 -1C23 -3 27 5 24 11C21 18 10 18 7 12C3 6 8 -1 15 -1ZM49 -1C41 -3 37 5 40 11C43 18 54 18 57 12C61 6 56 -1 49 -1Z", front: "M16 32C13 18 21 10 32 10C43 10 51 18 48 32C46 25 42 20 32 18C22 20 18 25 16 32Z", mark: "M12 5C14 3 17 5 15 8M49 5C51 3 54 5 52 8" },
  couettes: { front: "M15 33C12 17 21 9 32 9C43 9 52 17 49 33C46 25 40 20 32 14C24 20 18 25 15 33Z", over: "M14 36C8 37 9 42 12 43C8 45 9 50 12 51C9 53 10 58 13 59L14 63L16 59C19 58 19 53 17 51C20 50 20 45 17 43C20 42 20 37 14 36ZM50 36C44 37 44 42 47 43C44 45 44 50 47 51C45 53 45 58 48 59L50 63L51 59C54 58 55 53 52 51C55 50 56 45 52 43C55 42 56 37 50 36Z" },
  frisee: { back: "M41 9C42 0 53 -2 56 5C62 8 60 15 58 18C62 23 60 29 56 31C58 36 54 41 50 40C46 34 47 22 45 18C41 17 40 13 41 9Z", front: "M16 32C13 18 21 10 32 10C43 10 51 18 48 32C46 25 42 20 32 18C22 20 18 25 16 32Z", mark: "M50 6C53 6 54 9 51 10M52 17C56 17 56 21 53 22M52 29C55 29 55 33 52 33" },
  couronne: { front: "M16 24C10 27 11 36 16 40C17 35 17 30 19 26ZM48 24C54 27 53 36 48 40C47 35 47 30 45 26Z" },
  chauve: {},
  carre: { back: "M32 8C48 8 53 20 52 33L53 48C48 50 44 49 42 47L22 47C20 49 16 50 11 48L12 33C11 20 16 8 32 8Z", front: "M15 33C12 17 21 9 32 9C43 9 52 17 49 33L46 26L18 26Z" },
  long: { back: "M32 7C49 7 53 20 52 33L55 60C49 63 45 62 42 60L22 60C19 62 15 63 9 60L12 33C11 20 15 7 32 7Z", front: "M15 34C12 17 21 8 32 8C43 8 52 17 49 34C46 28 40 22 33 15C28 22 19 27 15 34Z" },
  queue: { back: "M44 12C56 8 62 20 57 32C56 40 58 44 55 48C49 44 47 34 47 24Z", front: crop },
  chignonbas: { back: "M32 44C41 44 46 48 46 54C46 60 41 62 32 62C23 62 18 60 18 54C18 48 23 44 32 44Z", front: "M15 33C12 17 21 9 32 9C43 9 52 17 49 33C46 25 40 20 32 16C24 20 18 25 15 33Z" },
  chignon: { back: "M32 -1C39 -1 42 4 41 8C40 13 36 14 32 14C28 14 24 13 23 8C22 4 25 -1 32 -1Z", front: "M15 33C12 17 21 9 32 9C43 9 52 17 49 33C46 27 40 21 32 17C24 21 18 27 15 33Z" },
  tresse: { front: "M15 34C12 17 21 8 32 8C43 8 52 17 49 34C46 28 40 22 33 15C28 22 19 27 15 34Z", over: "M46 34C52 34 53 39 50 41C54 43 53 48 50 49C53 51 52 56 49 57L48 62L45 57C42 55 42 51 45 49C41 47 42 43 45 41C42 39 42 35 46 34Z" },
};
const beards = {
  jours: { d: "M17 37C19 40 21 41 24 40C28 38 36 38 40 40C43 41 45 40 47 37C46 47 39 53 32 53C25 53 18 47 17 37Z", soft: true },
  courte: { d: "M16 34C18 39 20 41 24 40C28 37.500 36 37.500 40 40C44 41 46 39 48 34C48 48 41 56 32 56C23 56 16 48 16 34ZM28 44C30 43 34 43 36 44C35 47 29 47 28 44Z" },
  longue: { d: "M16 34C18 39 20 41 24 40C28 37.500 36 37.500 40 40C44 41 46 39 48 34C50 50 41 64 32 64C23 64 14 50 16 34ZM28 44C30 43 34 43 36 44C35 47 29 47 28 44Z" },
  bouc: { d: "M27 48C30 50 34 50 37 48C38 54 35 59 32 59C29 59 26 54 27 48Z" },
  capitaine: { d: "M14 33C17 39 20 42 25 43C28 46 36 46 39 43C44 42 47 39 50 33C54 48 46 63 32 63C18 63 10 48 14 33Z" },
  collier: { d: "M16 32C17 41 20 51 32 51C44 51 47 41 48 32C51 47 43 58 32 58C21 58 13 47 16 32Z" },
  imperiale: { d: "M29 48.500C31 49.500 33 49.500 35 48.500C35 54 33.500 60 32 62C30.500 60 29 54 29 48.500Z" },
  pattes: { d: "M15.500 30L20 30C21 36 21 42 23 46C19 45 16 40 15.500 30ZM48.500 30L44 30C43 36 43 42 41 46C45 45 48 40 48.500 30Z" },
};
const moustaches = {
  fine: { d: "M23 43C26 41 30 40.500 32 41.500C34 40.500 38 41 41 43C38 42.500 34 42.500 32 43C30 42.500 26 42.500 23 43Z" },
  brosse: { d: "M22 44.500C22 40 27 38 32 38C37 38 42 40 42 44.500C36 43.500 28 43.500 22 44.500Z" },
  croc: { d: "M32 40C36 38.500 39 41.500 42.500 40.500C45.500 39.500 47 36 46.500 30C49.500 37 48 43 43.500 44C39 45 35 43.500 32 42.500C29 43.500 25 45 20.500 44C16 43 14.500 37 17.500 30C17 36 18.500 39.500 21.500 40.500C25 41.500 28 38.500 32 40Z" },
  fer: { d: "M21 55C20 47 21 39 32 39C43 39 44 47 43 55L38.500 55C38.500 48 38 44 35 43C33 42.500 31 42.500 29 43C26 44 25.500 48 25.500 55Z" },
  moustache: { d: "M23 43C24 38.500 29 38 32 40C35 38 40 38.500 41 43C38 43 35 43.500 32 42.500C29 43.500 26 43 23 43Z" },
  guidon: { d: "M32 40C35 37.500 39 41 42 41C45 41 46 38 45 36C49 38 47 45 42 45C38 45 35 44 32 42.500C29 44 26 45 22 45C17 45 15 38 19 36C18 38 19 41 22 41C25 41 29 37.500 32 40Z" },
  gauloise: { d: "M22 53C20 47 22 39 32 39.500C42 39 44 47 42 53C39 53 39 47 37 44C34 42.500 30 42.500 27 44C25 47 25 53 22 53Z" },
};
const cap = (c, peak = c, mark, front) => (
    <>
      <P fill={c} d="M14 24C14 11 22 6 32 6C42 6 50 11 50 24C40 20 24 20 14 24Z" />
      {front && <P fill={front} d="M22 21C21 13 25 7 32 6C39 7 43 13 42 21C36 20 28 20 22 21Z" />}
      <P fill={peak} d="M14 24C24 19 40 19 50 24C54 27 53 30 49 29C40 25 24 25 15 29C11 30 10 27 14 24Z" />
      {mark}
    </>
  ),
  bucket = (c, edge, mark) => <><P fill={c} d="M19 20C19 9 24 6 32 6C40 6 45 9 45 20Z" /><P fill={edge} d="M19 19C27 22 37 22 45 19L54 29C42 34 22 34 10 29Z" />{mark}</>,
  wool = (c, cuff, mark) => <><P fill={c} d="M16 20C15 8 22 2 32 2C42 2 49 8 48 20Z" /><P fill={cuff} d="M14 18C25 14 39 14 50 18L50 26C39 22 25 22 14 26Z" /><P {...thin} d="M23 16L23 23M29 15L29 22M35 15L35 22M41 16L41 23" />{mark}</>,
  peakOnly = (c, peak, mark) => <><P fill={c} d="M14 20C24 14 40 14 50 20L50 25C40 21 24 21 14 25Z" /><P fill={peak} d="M14 24C24 19 40 19 50 24C54 28 53 32 49 31C40 26 24 26 15 31C11 32 10 28 14 24Z" />{mark}</>,
  stroke = (colour, d) => <P {...thin} stroke={colour} strokeWidth="2.200" d={d} />;
const hats = {
  "decathlong-bob": () => bucket("#8f979e", "#4d565f", stroke("#fff", "M26 15L38 15")),
  "bonnet-mame": () => <>{wool("#7a4a78", "#4f8a6b", stroke("#e3b23c", "M18 12Q32 8 46 12"))}<circle {...line} cx="32" cy="1" r="4.500" fill="#e3b23c" /></>,
  "leopard-bob": () => bucket("#d3a663", "#d3a663", <><circle cx="26" cy="11" r="1.7" fill="#2a1c14" /><circle cx="34" cy="10" r="1.7" fill="#2a1c14" /><circle cx="39" cy="15" r="1.7" fill="#2a1c14" /><circle cx="30" cy="16" r="1.7" fill="#2a1c14" /><circle cx="18" cy="27" r="1.7" fill="#2a1c14" /><circle cx="27" cy="28" r="1.7" fill="#2a1c14" /><circle cx="37" cy="28" r="1.7" fill="#2a1c14" /><circle cx="46" cy="27" r="1.7" fill="#2a1c14" /></>),
  pasteque: () => bucket("#cf4552", "#2f7a45", <><circle cx="26" cy="12" r="1.3" fill="#2a1a1c" /><circle cx="33" cy="10" r="1.3" fill="#2a1a1c" /><circle cx="38" cy="14" r="1.3" fill="#2a1a1c" /><circle cx="30" cy="16" r="1.3" fill="#2a1a1c" /></>),
  sombrero: () => <><P fill="#e0bd72" d="M22 20C23 8 27 2 32 2C37 2 41 8 42 20Z" /><P fill="#e0bd72" d="M1 19C8 22 16 19 22 18C28 20 36 20 42 18C48 19 56 22 63 19C60 32 4 32 1 19Z" />{stroke("#c22a35", "M22 16Q32 19 42 16")}</>,
  "obtus-bob": () => bucket("#24262b", "#24262b", <>{stroke("#ecc52c", "M26 14L38 14")}{stroke("#ecc52c", "M12 28C24 32 40 32 52 28")}</>),
  "fede-bob": () => bucket("#16233f", "#16233f", <>{stroke("#c22a35", "M12 28C24 32 40 32 52 28")}<P fill="#fff" stroke="#ffd16c" strokeWidth="1.500" d="M28 9L36 9L36 14L32 18L28 14Z" /></>),
  "ms-visiere": () => peakOnly("#f6f5f1", "#16233f"),
  melon: () => <><P fill="#24262b" d="M18 21C18 9 24 4 32 4C40 4 46 9 46 21Z" /><P fill="#4a4c55" d="M18 17C27 20 37 20 46 17L46 22C37 25 27 25 18 22Z" /><P fill="#24262b" d="M6 23C14 20 17 21 18 21C27 25 37 25 46 21C47 21 50 20 58 23C52 31 12 31 6 23Z" /></>,
  feutre: () => <><P fill="#77797e" d="M18 21C18 10 20 5 26 5C29 5 30 7 32 7C34 7 35 5 38 5C44 5 46 10 46 21Z" /><P fill="#1b1d22" d="M18 17C27 20 37 20 46 17L46 22C37 25 27 25 18 22Z" /><P fill="#77797e" d="M6 23C14 20 17 21 18 21C27 25 37 25 46 21C47 21 50 20 58 23C52 31 12 31 6 23Z" /></>,
  toque: () => <><P fill="#f6f5f1" d="M20 26L19 15C11 12 13 2 22 4C25 -1 39 -1 42 4C51 2 53 12 45 15L44 26Z" /><P {...thin} d="M27 9L27 18M32 8L32 18M37 9L37 18" /><P fill="#f6f5f1" d="M19 20C27 23 37 23 45 20L45 27C37 30 27 30 19 27Z" /></>,
  "elderape-bonnet": () => wool("#24262b", "#dfe64a"),
  "fer-filet": () => cap("#8e1527", "#8e1527", stroke("#fff", "M27 15L37 15"), "#24252a"),
  "shiltonton-bonnet": () => wool("#e7d9bb", "#2c3d66"),
  hautdeforme: () => <><P fill="#24212a" d="M19 21L17 1C26 -1 38 -1 47 1L45 21Z" /><P fill="#8e1f2f" d="M18 17C27 20 37 20 46 17L46 22C37 25 27 25 18 22Z" /><P fill="#24212a" d="M6 23C14 20 17 21 18 21C27 25 37 25 46 21C47 21 50 20 58 23C52 31 12 31 6 23Z" /></>,
  routier: () => cap("#2f5a45", "#2f5a45", null, "#e9dfc4"),
  chasse: () => cap("#7a7753", "#7a7753", <><path fill="#4c5538" d="M20 14q5-4 9 0t-4 5-5-5zM38 11q5-2 7 2t-4 4-3-6zM22 26q5-2 8 0-4 2-8 0z" /><path fill="#3a3527" d="M30 9q4-2 5 1t-5-1zM38 25q4-1 7 1-4 1-7-1z" /></>),
  "shiltonton-feutre": () => <><P fill="#e7d9bb" d="M18 21C18 10 20 5 26 5C29 5 30 7 32 7C34 7 35 5 38 5C44 5 46 10 46 21Z" /><P fill="#2c3d66" d="M18 17C27 20 37 20 46 17L46 22C37 25 27 25 18 22Z" /><P fill="#e7d9bb" d="M6 23C14 20 17 21 18 21C27 25 37 25 46 21C47 21 50 20 58 23C52 31 12 31 6 23Z" /></>,
  bonnet: (c) => wool(c, c),
  marin: () => wool("#b8352f", "#b8352f"),
  "fede-bonnet": () => <>{wool("#16233f", "#16233f", stroke("#c22a35", "M18 12Q32 8 46 12"))}<circle {...line} cx="32" cy="1" r="4.500" fill="#f3eee0" /></>,
  "obtus-bonnet": () => wool("#24262b", "#24262b", stroke("#ffef12", "M27 19L37 19")),
  gavroche: () => <><P fill="#8a7a63" d="M12 23C10 13 20 6 33 7C46 7 54 14 52 23C40 19 24 19 12 23Z" /><P {...thin} d="M22 11L20 20M32 8L32 19M42 10L44 20M14 16Q32 11 51 16" /><P fill="#7d6d57" d="M16 23C25 19 39 19 48 23C50 26 48 28 45 27C37 24 27 24 19 27C16 28 14 26 16 23Z" /></>,
  "ms-casquette": () => cap("#16233f", "#16233f", stroke("#fff", "M27 17L29 11L32 15L35 11L37 17")),
  "decathlong-casquette": () => cap("#8f979e", "#4d565f", stroke("#3643ba", "M25 15L39 15")),
  "fede-casquette": () => cap("#16233f", "#c22a35", <P fill="#fff" stroke="#ffd16c" strokeWidth="1.500" d="M28 10L36 10L36 15L32 19L28 15Z" />),
  "elderape-casquette": () => cap("#24262b", "#dfe64a", stroke("#fff", "M26 15Q32 10 38 14")),
  "fer-casquette": () => cap("#2a2b2f", "#c22a35", <circle cx="32" cy="14" r="4" fill="none" stroke="#c22a35" strokeWidth="2.200" />),
  "shiltonton-casquette": () => cap("#e7d9bb", "#2c3d66", stroke("#2c3d66", "M25 13L39 13M28 17L36 17")),
  "obtus-filet": () => cap("#24262b", "#24262b", stroke("#24262b", "M26 15L38 15"), "#f3eee0"),
  "petard-filet": () => cap("#5b36a8", "#5b36a8", stroke("#5b36a8", "M29 18L35 11"), "#f3eee0"),
  "fleurs-bob": () => bucket("#23483d", "#23483d", <><circle cx="26" cy="13" r="3" fill="#e06a78" /><circle cx="37" cy="15" r="3" fill="#f0b35a" /><circle cx="20" cy="27" r="2.500" fill="#f3eee0" /><circle cx="43" cy="27" r="2.500" fill="#e06a78" /></>),
  "ms-bob": () => bucket("#fff", "#16233f", stroke("#16233f", "M27 17L29 11L32 15L35 11L37 17")),
  "petard-bob": () => bucket("#5b36a8", "#48298a", stroke("#f3eee0", "M29 17L35 10")),
  "elderape-visiere": () => peakOnly("#24262b", "#dfe64a"),
  croupier: () => peakOnly("#1f5b45", "#2f8f69"),
  "fer-bandana": () => hats.bandana("#24252a"),
  casquette: (c) => (
    <>
      <P fill={c} d="M14 24C14 11 22 6 32 6C42 6 50 11 50 24C40 20 24 20 14 24Z" />
      <P fill={c} d="M14 24C24 19 40 19 50 24C54 27 53 30 49 29C40 25 24 25 15 29C11 30 10 27 14 24Z" />
      <P {...thin} d="M32 6L32 20" />
    </>
  ),
  bob: (c) => (
    <>
      <P fill={c} d="M19 20C19 9 24 6 32 6C40 6 45 9 45 20Z" />
      <P fill={c} d="M19 19C27 22 37 22 45 19L54 29C42 34 22 34 10 29Z" />
      <P {...thin} strokeDasharray="2 3" d="M14 28C26 31 38 31 50 28" />
    </>
  ),
  beret: (c) => (
    <>
      <P fill={c} d="M17 23C9 21 8 12 18 8C30 3 50 5 55 14C58 21 52 23 47 23C38 20 26 20 17 23Z" />
      <P d="M31 5L32 1" fill="none" />
    </>
  ),
  paille: () => (
    <>
      <P fill="#eccb7d" d="M20 20C20 8 25 5 32 5C39 5 44 8 44 20Z" />
      <P fill="#eccb7d" d="M4 25C12 19 52 19 60 25C54 31 10 31 4 25Z" />
      <P fill="#8f4436" d="M20 16L44 16L44 21C37 22.500 27 22.500 20 21Z" />
    </>
  ),
  visiere: (c) => (
    <>
      <P fill={c} d="M15 22C24 17 40 17 49 22L49 27C40 23 24 23 15 27Z" />
      <P fill={c} d="M15 26C24 22 40 22 49 26C57 31 54 35 49 33C40 29 24 29 15 33C10 35 7 31 15 26Z" />
    </>
  ),
  bandana: (c) => (
    <>
      <P fill={c} d="M49 24L59 20L58 28L61 34L50 28Z" />
      <P fill={c} d="M14 28C13 13 22 9 32 9C42 9 51 13 50 28C40 21 24 21 14 28Z" />
      <g fill="#fff">
        <circle cx="24" cy="17" r="1.800" />
        <circle cx="32" cy="14" r="1.800" />
        <circle cx="40" cy="17" r="1.800" />
      </g>
    </>
  ),
  canotier: () => (
    <>
      <P fill="#f0d793" d="M20 6L44 6L45 20L19 20Z" />
      <P fill="#25304f" d="M19.500 14L44.500 14L45 20L19 20Z" />
      <P fill="#f0d793" d="M7 20L57 20C58 23 57 25 55 25L9 25C7 25 6 23 7 20Z" />
    </>
  ),
  capeline: (c) => (
    <>
      <P fill={c} d="M20 19C19 9 24 5 32 5C40 5 45 9 44 19Z" />
      <P fill={c} d="M20 18C28 21 36 21 44 18C56 20 64 28 62 33C54 28 44 27 32 27C20 27 10 28 2 33C0 28 8 20 20 18Z" />
      <P fill="#e06a9a" d="M42 16L51 12L50 21Z" />
    </>
  ),
  helice: (c) => (
    <>
      <P fill={c} d="M14 25C14 13 22 9 32 9C42 9 50 13 50 25C40 21 24 21 14 25Z" />
      <P fill="#e9c93a" d="M25 10C27 9 37 9 39 10C41 14 42 18 42 21.500C36 20.500 28 20.500 22 21.500C22 18 23 14 25 10Z" />
      <P d="M32 9L32 3" fill="none" />
      <P fill="#d2222c" d="M32 3C26 -2 17 -1 16 2C18 6 27 6 32 3C38 -2 47 -1 48 2C46 6 37 6 32 3Z" />
    </>
  ),
  couronne: () => (
    <>
      <P fill="#ffca1c" d="M15 25L12 7L23 15L32 3L41 15L52 7L49 25C40 21 24 21 15 25Z" />
      <circle cx="32" cy="15" r="2.500" fill="#d2222c" />
    </>
  ),
};
const frame = (shape, glass, colour, wide = 2.4) => <g fill={glass} stroke={colour} strokeWidth={wide} strokeLinejoin="round">{shape}</g>,
  visor = <path d="M14 27L50 27C50 34 46 38 40 38C36 38 34 35 32 34C30 35 28 38 24 38C18 38 14 34 14 27Z" />,
  thick = <path d="M16 28L30 28.500L29 36C27 39 20 39 18 36ZM48 28L34 28.500L35 36C37 39 44 39 46 36ZM29 29.500L35 29.500" />,
  star = "M0 -7.500L2.200 -2.600L7.300 -2.300L3.400 1.200L4.600 6.300L0 3.500L-4.600 6.300L-3.400 1.200L-7.300 -2.300L-2.200 -2.600Z";
const glasses = {
  comptable: () => frame(<><path transform="translate(23 33)" d="M-6.500 -4L6.500 -4L6 4L-6 4Z" /><path transform="translate(41 33)" d="M-6.500 -4L6.500 -4L6 4L-6 4Z" /><path d="M30.500 32L33.500 32" /></>, "#fff6", "#2b2d33", 2.4),
  marguerite: () => frame(<><path transform="translate(23 33)" d="M0 -7.500A3.600 3.600 0 0 1 5.500 -4.500A3.600 3.600 0 0 1 5.500 3.500A3.600 3.600 0 0 1 0 7A3.600 3.600 0 0 1 -5.500 3.500A3.600 3.600 0 0 1 -5.500 -4.500A3.600 3.600 0 0 1 0 -7.500Z" /><path transform="translate(41 33)" d="M0 -7.500A3.600 3.600 0 0 1 5.500 -4.500A3.600 3.600 0 0 1 5.500 3.500A3.600 3.600 0 0 1 0 7A3.600 3.600 0 0 1 -5.500 3.500A3.600 3.600 0 0 1 -5.500 -4.500A3.600 3.600 0 0 1 0 -7.500Z" /><path d="M30.500 32L33.500 32" /></>, "#e0a92ac0", "#f6f5f1", 2.2),
  "lecture-tata": () => frame(glasses.lecture().props.children, "#fff6", "#b03a52", 2),
  "elderape-soleil": () => frame(thick, "#1d1f24", "#dfe64a"),
  geantes: () => frame(<><path transform="translate(23 33)" d="M-8 -8L8 -8L8 8L-8 8Z" /><path transform="translate(41 33)" d="M-8 -8L8 -8L8 8L-8 8Z" /><path d="M30.500 32L33.500 32" /></>, "#5a1f3a80", "#d6456f", 3),
  octogonales: () => frame(<><path transform="translate(23 33)" d="M-6.500 -2.700L-2.700 -6L2.700 -6L6.500 -2.700L6.500 2.700L2.700 6L-2.700 6L-6.500 2.700Z" /><path transform="translate(41 33)" d="M-6.500 -2.700L-2.700 -6L2.700 -6L6.500 -2.700L6.500 2.700L2.700 6L-2.700 6L-6.500 2.700Z" /><path d="M30.500 32L33.500 32" /></>, "#8a3f5890", "#b9793f", 2),
  "petard-fleur": () => frame(<><path transform="translate(23 33)" d="M0 -7.500A3.600 3.600 0 0 1 5.500 -4.500A3.600 3.600 0 0 1 5.500 3.500A3.600 3.600 0 0 1 0 7A3.600 3.600 0 0 1 -5.500 3.500A3.600 3.600 0 0 1 -5.500 -4.500A3.600 3.600 0 0 1 0 -7.500Z" /><path transform="translate(41 33)" d="M0 -7.500A3.600 3.600 0 0 1 5.500 -4.500A3.600 3.600 0 0 1 5.500 3.500A3.600 3.600 0 0 1 0 7A3.600 3.600 0 0 1 -5.500 3.500A3.600 3.600 0 0 1 -5.500 -4.500A3.600 3.600 0 0 1 0 -7.500Z" /><path d="M30.500 32L33.500 32" /></>, "#d9a62a90", "#5b36a8", 2.2),
  "rondes-vertes": () => frame(<><path transform="translate(23 33)" d="M0 -6.500A6.500 6.500 0 1 1 -.01 -6.500Z" /><path transform="translate(41 33)" d="M0 -6.500A6.500 6.500 0 1 1 -.01 -6.500Z" /><path d="M30.500 32L33.500 32" /></>, "#1f4a38", "#b8bcc2", 2.2),
  "ms-vue": () => <>{frame(<><path transform="translate(23 33)" d="M-6.500 -4L6.500 -4L6 4L-6 4Z" /><path transform="translate(41 33)" d="M-6.500 -4L6.500 -4L6 4L-6 4Z" /><path d="M30.500 32L33.500 32" /></>, "#fff6", "#16233f", 2.4)}<path d="M12 31L16 31M48 31L52 31" stroke="#fff" strokeWidth="2.600" /></>,
  "fede-vue": () => <>{frame(<><path transform="translate(23 33)" d="M-6.500 -4L6.500 -4L6 4L-6 4Z" /><path transform="translate(41 33)" d="M-6.500 -4L6.500 -4L6 4L-6 4Z" /><path d="M30.500 32L33.500 32" /></>, "#fff6", "#16233f", 2.4)}<path d="M12 31L16 31M48 31L52 31" stroke="#c22a35" strokeWidth="2.600" /></>,
  "aviateur-nuit": () => frame(glasses.aviateur("#3a3f47").props.children, "#d9b23a90", "#3a3f47", 2),
  pixels: () => frame(<path d="M14 28H50V32H47V35H44V38H36V35H33V32H31V35H28V38H20V35H17V32H14Z" />, "#15161a", "#15161a", 1.6),
  "fer-soleil": () => <>{frame(thick, "#17181c", "#3a3b40", 3)}<path d="M12 29L17 29M47 29L52 29" stroke="#c22a35" strokeWidth="2.600" /></>,
  "decathlong-vue": () => glasses.vue("#6c757e"),
  "obtus-sport": () => frame(visor, "#b98a1c", "#1b1d22"),
  "mouches-star": () => frame(<><path transform="translate(23 33)" d="M0 -8A8 8 0 1 1 -.01 -8Z" /><path transform="translate(41 33)" d="M0 -8A8 8 0 1 1 -.01 -8Z" /><path d="M30.500 32L33.500 32" /></>, "#6a2f52b0", "#f6f5f1", 2.4),
  "shiltonton-vue": () => frame(<><path transform="translate(23 33)" d="M-6.500 -2.700L-2.700 -6L2.700 -6L6.500 -2.700L6.500 2.700L2.700 6L-2.700 6L-6.500 2.700Z" /><path transform="translate(41 33)" d="M-6.500 -2.700L-2.700 -6L2.700 -6L6.500 -2.700L6.500 2.700L2.700 6L-2.700 6L-6.500 2.700Z" /><path d="M30.500 32L33.500 32" /></>, "#fff6", "#c9a24a", 2),
  "sport-1987": () => frame(visor, "#4a2f6a", "#e85fa0"),
  "decathlong-soleil": () => frame(visor, "#23262c", "#8f979e"),
  "ms-sport": () => frame(visor, "#24406e", "#fff"),
  "elderape-sport": () => frame(visor, "#a3702a", "#dfe64a"),
  "obtus-soleil": () => <>{frame(thick, "#17181c", "#17181c", 3)}<path d="M12 29L17 29M47 29L52 29" stroke="#e9b838" strokeWidth="2.600" /></>,
  "shiltonton-soleil": () => frame(thick, "#35512f", "#7a4a28", 3),
  "fede-aviateur": () => frame(glasses.aviateur("#c3c7cc").props.children, "#1b2a4d", "#c3c7cc", 2),
  lecture: () => frame(<path d="M17 33L30 33C30 38 27 41 23.500 41C20 41 17 38 17 33ZM47 33L34 33C34 38 37 41 40.500 41C44 41 47 38 47 33ZM30 34L34 34" />, "#fff6", "#a9823c", 2),
  papillon: () => frame(<path d="M13 25C20 27 27 28 30 31C29 37 26 38 22 38C17 38 15 32 13 25ZM51 25C44 27 37 28 34 31C35 37 38 38 42 38C47 38 49 32 51 25ZM30 31L34 31" />, "#fff6", "#7a2f3d"),
  mouche: () => frame(<><circle cx="23" cy="33" r="8" /><circle cx="41" cy="33" r="8" /></>, "#6f4322b0", "#6b3d22"),
  "petard-etoile": () => frame(<><path transform="translate(23 33)" d={star} /><path transform="translate(41 33)" d={star} /></>, "#2f1d55c0", "#5b36a8", 2),
  vue: (c) => <g fill="#fff6" stroke={c} strokeWidth="2.600"><rect x="17.500" y="28" width="12" height="9.500" rx="3" /><rect x="34.500" y="28" width="12" height="9.500" rx="3" /><path d="M29.500 31L34.500 31" /></g>,
  rondes: (c) => <g fill="#fff6" stroke={c} strokeWidth="2.400"><circle cx="24" cy="32.500" r="6" /><circle cx="40" cy="32.500" r="6" /><path d="M30 32L34 32" /></g>,
  soleil: (c) => <g fill="#1d2a3a" stroke={c} strokeWidth="2.600"><path d="M16 28L30 28.500L29 36C27 39 20 39 18 36ZM48 28L34 28.500L35 36C37 39 44 39 46 36Z" /><path d="M29 29.500L35 29.500" /></g>,
  aviateur: (c) => <g fill="#8a5a2bcc" stroke={c} strokeWidth="2"><path d="M17 28L30 28.500C30 36 27 40 23 40C19 40 17 35 17 28ZM47 28L34 28.500C34 36 37 40 41 40C45 40 47 35 47 28Z" /><path d="M30 28.500L34 28.500M29 31.500L35 31.500" /></g>,
  coeur: (c) => <g fill="#e0466f" stroke={c} strokeWidth="2.200"><path d="M23.500 40C17 35 16 32 17 29.500C18.500 26.500 22 27 23.500 30C25 27 28.500 26.500 30 29.500C31 32 30 35 23.500 40ZM40.500 40C34 35 33 32 34 29.500C35.500 26.500 39 27 40.500 30C42 27 45.500 26.500 47 29.500C48 32 47 35 40.500 40Z" /><path d="M30.500 31L33.500 31" /></g>,
  plongee: (c) => <g fill="#8fd6ea99" stroke={c} strokeWidth="3.200"><path d="M15 26L49 26C51 33 48 40 43 40C39 40 36 39 35 36L29 36C28 39 25 40 21 40C16 40 13 33 15 26Z" /><path d="M52 40L52 12" stroke="#f05e27" strokeWidth="4" /></g>,
};
const eyes = {
  amande: "M19.500 32.500C22 29.500 26 29.500 28.500 32.500C26 35 22 35 19.500 32.500Z",
  ronds: "M24 28A4.300 4.300 0 1 1 23.990 28Z",
  tombants: "M20 34C21 30 25 29.500 28.500 31.500C27 35 23 36 20 34Z",
  plisses: "M19.500 32.500C22 31 26 31 28.500 32.500C26 33.800 22 33.800 19.500 32.500Z",
  brides: "M19 31.500C22 30 26 31 28.500 33.500C25 35 21 34.500 19 31.500Z",
  enfonces: "M19.500 33C22 30.500 26 30.500 28.500 33C26 35 22 35 19.500 33Z",
};
const brows = {
  droits: ["M19.500 26.500L28 26", 2.6],
  fins: ["M19.500 26.500C22 25 25 25 28 26", 1.3],
  arques: ["M19 27.500C21 23.500 25 23.500 28.500 26", 2.2],
  epais: ["M19.500 26.500C22 25.500 25 25.500 28 26.300", 4.2],
  broussaille: ["M18.500 27.500L20 24.500L21.500 27L23 24L24.500 27L26 24.500L28.500 27", 2.2],
  mono: ["M19.500 26.500C24 25 28 26.500 32 27", 3.4],
  encoche: ["M19.500 26.500L28 26", 3.6],
};
// A second colour, cut to the shape of the hair. `long`: whether it falls behind the face.
const streaks = {
  devant: () => <path d="M39 6C36 14 37 22 40 34" strokeWidth="7" />,
  balayage: () => <path d="M20 6C15 18 14 34 13 56M28 6C25 14 23 20 21 30M36 6C38 14 41 20 43 30M44 6C49 18 50 34 51 56" strokeWidth="3" />,
  pointes: (long) => <path d={long ? "M6 52L58 52" : "M12 10C22 5 42 5 52 10"} strokeWidth={long ? 18 : 12} />,
};
const noses = {
  droit: "M31 32L30 41C31 42.200 33.500 42.200 35 41",
  retrousse: "M31.500 33C31.500 36 31 38 29.500 40C31 42 34 41.500 35 39.500",
  long: "M31 30L29.500 44C31 45.500 34 45.500 35.500 44",
  aquilin: "M31 31C28 35 28.500 38 29 41.500C31 43 33 42.500 35 41.500",
  large: "M31 33L28 40C28 43 31 42 32 42C33 42 36 43 36 40",
  patate: "M30.500 34C26.500 38 27 43 32 43C37 43 37.500 38 33.500 36",
  busque: "M32 29.500C27.500 33 27 37.500 28 41.500C30 44 33.500 43.500 35.500 41.500",
  epate: "M31 34L26.500 40C26 43.500 30 42.500 32 42.500C34 42.500 38 43.500 37.500 40",
  trompette: "M32 32C32 35 30.500 36.500 28 38C28.500 41.500 33 42 36 39.500",
};
const mouths = {
  moyenne: <P {...thin} strokeWidth="2.200" d="M27 46C30 48 34 48 37 46" />,
  fine: <P {...thin} d="M27 46.500L37 46.500" />,
  pleine: <P fill="#c4574f" strokeWidth="1.500" d="M26 46C28 43.500 30 43.500 32 44.500C34 43.500 36 43.500 38 46C36 50 28 50 26 46Z" />,
  large: <P {...thin} strokeWidth="2.200" d="M23 45C28 49 36 49 41 45" />,
  coin: <P {...thin} strokeWidth="2.200" d="M27 47.500C31 48 35 47 38 43.500" />,
};
const twice = (shape, other = shape) => (
  <>
    {shape}
    <g transform="matrix(-1 0 0 1 64 0)">{other}</g>
  </>
);
// The whole head as it is chosen. `bare`: no hat nor glasses, to see what is under.
export function Head({ look, bare, box = "4 -2 56 66", near }) {
  const skin = colour(look, "peau"),
    hair = colour(look, "cheveux"),
    hairy = colour(look, "poils"),
    { back, front, over, mark, soft, edge } = hairs[look.coupe] ?? {},
    beard = beards[look.barbe],
    // The beards drawn whole have theirs.
    lip = moustaches[look.moustache !== "avec" ? look.moustache : lips[look.barbe]],
    lipped = colour(look, "moustachecol") ?? hairy,
    ear = { petites: 3.2, moyennes: 4.4, longues: 5.8, grandes: 6.8 }[look.oreilles],
    brow = brows[look.sourcils],
    own = useId(),
    streak = look.coupe !== "chauve" && streaks[look.meche],
    hat = !bare && hats[look.chapeau],
    lens = !bare && glasses[look.lunettes];
  const streaked = (shape, long) => streak && (
    <g fill="none" stroke={colour(look, "mechecol")} strokeLinecap="round">
      <clipPath id={own + long}><path d={shape} /></clipPath>
      <g clipPath={`url(#${own + long})`}>{streak(long)}</g>
      <path d={shape} {...line} />
    </g>
  );
  return (
    <svg viewBox={box} className={near ? "near" : undefined} aria-hidden="true">
      {back && <P fill={hair} d={back} />}
      {back && streaked(back, !["afro", "frisettes", "crete", "pompons", "chignon"].includes(look.coupe))}
      <P fill={skin} d="M25 48L25 64L39 64L39 48Z" />
      {twice(<ellipse {...line} fill={skin} cx={look.oreilles === "grandes" ? 13 : 15.5} cy="35" rx={ear * 0.75} ry={ear * 1.15} />)}
      <P fill={skin} d={faces[look.tete]} />
      {chins[look.menton] && <P fill={skin} d={chins[look.menton]} />}
      {look.menton === "fendu" && <P {...thin} d="M32 50.500L32 53.500" />}
      {look.signe === "joues" && twice(<ellipse cx="22" cy="41" rx="4" ry="2.800" fill="#e2463a88" />)}
      {look.signe === "rousseur" && twice(<g fill="#a4562c"><circle cx="21" cy="39" r="1" /><circle cx="24.500" cy="38" r="1" /><circle cx="23" cy="41.500" r="1" /><circle cx="27" cy="40.500" r=".9" /></g>)}
      {look.signe === "grain" && <circle cx="39.500" cy="43" r="1.500" fill="#3a2016" />}
      {look.signe === "graindroit" && <circle cx="24.500" cy="43" r="1.500" fill="#3a2016" />}
      {look.signe === "grainlevre" && <circle cx="39.500" cy="45.500" r="1.400" fill="#3a2016" />}
      {look.signe === "pansement" && <g transform="rotate(-14 42 40)"><rect {...thin} strokeWidth="1.300" x="35.500" y="37.500" width="13" height="5.400" rx="2.700" fill="#d99a62" /><rect x="39.600" y="38.200" width="4.800" height="4" fill="#fbefdc" /></g>}
      {look.signe === "rides" && twice(<P {...thin} strokeWidth="1.300" d="M16.500 32L18.500 33M17 35.500L19 35M26 41C24.500 43 24 45 24.500 47" />)}
      {look.signe === "cicatrice" && <P {...thin} stroke="#a8453c" d="M38 25L43 39M37.500 30L41 28.500M39.500 35.500L43 34" />}
      {beard && <path d={beard.d} fill={hairy} fillRule="evenodd" opacity={beard.soft ? 0.42 : 1} {...(beard.soft ? {} : { ...line, strokeWidth: 1.8 })} />}
      {beard && look.moustache !== "avec" && ["jours", "courte", "longue"].includes(look.barbe) && <path d="M22 44C22 39 27 37 32 37C37 37 42 39 42 44Z" fill={skin} />}
      {lip && <path d={lip.d} fill={lipped} {...line} strokeWidth="1.800" />}
      {twice(...(look.regard === "siens" ? ["#5b3720", "#5b3720"] : [...eyesOf(look.regard)].reverse()).map((iris) => (
        <>
          <path d={eyes[look.yeux]} fill="#fff" stroke={ink} strokeWidth="1.500" />
          <circle cx="24.200" cy="32.500" r={look.yeux === "plisses" ? 1.3 : 2.1} fill={iris} />
          {look.yeux === "enfonces" && <path d="M19 29.500C22 27.500 26 27.500 29 30" fill="none" stroke={dark} strokeWidth="2.200" />}
          <path d={brow[0]} fill="none" stroke={hairy} strokeWidth={brow[1]} strokeLinecap="round" strokeLinejoin="round" />
        </>
      )))}
      <P {...thin} strokeWidth="1.900" d={noses[look.nez]} />
      {!["courte", "longue"].includes(look.barbe) && <g transform={look.barbe !== "aucune" ? "translate(0 .8)" : undefined}>{mouths[look.bouche]}</g>}
      {front && !(hat && ["brosse", "banane", "rockeur", "crete"].includes(look.coupe)) && <path d={front} fill={hair} opacity={soft ? 0.6 : 1} {...(edge === false || soft ? {} : line)} />}
      {front && !(back && look.meche === "pointes") && streaked(front, false)}
      {look.sourcils === "encoche" && <path d="M43.500 23L41 29.500" fill="none" stroke={skin} strokeWidth="2.200" />}
      {mark && !hat && <P {...thin} strokeWidth="1.400" d={mark} />}
      {look.coupe === "chauve" && !hat && <P {...thin} stroke="#fffc" strokeWidth="2.600" d="M23 21C25 18.500 27 17.500 30 17.500" />}
      {over && <P fill={hair} d={over} />}
      {["lunettes", "boulodrome"].includes(look.bronzage) && look.bronzed && <g fill="#fff" opacity=".6"><ellipse cx="24.500" cy="32.500" rx="6.500" ry="5" /><ellipse cx="39.500" cy="32.500" rx="6.500" ry="5" /><path d="M13 30L20 31L20 33L13 32ZM51 30L44 31L44 33L51 32ZM29 31L35 31L35 33L29 33Z" /></g>}
      {lens && lens(colour(look, "lunettescol"))}
      {hat && hat(colour(look, "chapeaucol"))}
    </svg>
  );
}

// ---- The clothes. `c`: their colour.
const shirt = "M22 10L8 18L12 30L18 27L18 56L46 56L46 27L52 30L56 18L42 10C38 15 26 15 22 10Z",
  rolled = "M22 10L10 17L6.500 38L15 40L18 30L18 56L46 56L46 30L49 40L57.500 38L54 17L42 10C38 15 26 15 22 10Z",
  sleeves = "M22 10L10 17L6 48L14 49L18 30L18 56L46 56L46 30L50 49L58 48L54 17L42 10C38 15 26 15 22 10Z";
const topClub = (base, accent, zip) => <><P fill={base} d={zip ? sleeves : shirt} /><path fill={accent} d="M13 16L22 10L46 28L46 38Z" /><path stroke="#122838" strokeWidth="3" d="M22 10Q32 21 42 10" />{zip && <path stroke="#122838" strokeWidth="2" d="M32 16V56" />}<circle cx="40" cy="20" r="3" fill="#ffc940" /></>;
const hoodie = (base, trim, mark) => <><P fill={base} d={sleeves} /><P fill={trim} d="M20 11C22 3 42 3 44 11C40 22 24 22 20 11Z" /><P fill={ink} stroke="none" d="M25 10C27 6 37 6 39 10C36 15 28 15 25 10Z" /><P {...thin} d="M29 19L29 30M35 19L35 30M23 50L26 41L38 41L41 50" />{mark}</>;
// A zipped jacket with a high collar. `panel`: the part in the other colour.
const jacket = (base, accent, mark, panel, zip = "#cfd2d6") => <><P fill={base} d={sleeves} />{accent && <P fill={accent} d={panel} />}{mark}<P fill={base} d="M23 5L41 5L42 12C38 16 26 16 22 12Z" /><path stroke={zip} strokeWidth="2.200" d="M32 6V56" /></>,
  collared = (base, collar, mark, arms = base) => <><P fill={arms} d={shirt} /><P fill={base} stroke="none" d="M19 14H45V54.500H19Z" />{mark}<P fill="none" d={shirt} /><P fill={collar} d="M22 10L32 20L42 10L38 7L26 7Z" /></>,
  buttoned = (base, cut, mark) => <><P fill={base} d={cut} />{mark}<P fill="none" d={cut} /><P fill={base} d="M24 9L32 20L40 9L43 14L36 24L32 20L28 24L21 14Z" /><P {...thin} d="M32 20L32 56" /></>;
const singlet = "M21 8L26 8C26 19 38 19 38 8L43 8C43 20 46 24 49 27L48 57L16 57L15 27C18 24 21 20 21 8Z",
  tank = (base, mark) => <><P fill={base} d={singlet} />{mark}<P fill="none" d={singlet} /></>,
  zipDown = (colour) => <path stroke={colour} strokeWidth="2.400" d="M32 19V33" />,
  // Over a T-shirt, whose sleeves show.
  gilet = (base, under, zip) => <><P fill={under} d={shirt} /><P fill={base} d="M23 7L17 18L18 56L46 56L47 18L41 7C37 11 27 11 23 7Z" /><P {...thin} d="M22 42L26 50M42 42L38 50" /><path stroke={zip} strokeWidth="2.400" d="M32 10V56" /></>;
const tops = {
  "fede-veste": () => jacket("#16233f", "#c43136", <P {...thin} stroke="#f3eee0" strokeWidth="2.200" d="M18 40L32 46L46 40" />, "M18 40L32 46L46 40L46 56L18 56Z"),
  "fede-polo": () => collared("#f3eee0", "#16233f", <><P fill="#16233f" d="M22 10L8 18L12 30L18 27L18 25L46 25L46 27L52 30L56 18L42 10L32 20Z" /><path stroke="#c43136" strokeWidth="2" d="M18 27H46" /></>),
  "fede-tshirt": () => <><P fill="#c43136" d={shirt} /><P fill="#16233f" stroke="#f3eee0" strokeWidth="1.600" d="M18 24L46 44L46 54L18 34Z" /><P fill="none" d={shirt} /></>,
  "ms-polo": () => collared("#f6f5f1", "#1c2436", <><path fill="#1c2436" d="M18 34H46V42H18Z" /><path stroke="#c43136" strokeWidth="1.800" d="M18 44.500H46" /></>),
  "ms-veste": () => <>{jacket("#1c2436", null, <P {...thin} stroke="#f6f5f1" strokeWidth="1.800" d="M37 30L39.500 24L41 28L43.500 24L44 30" />)}<P fill="#5d6675" d="M18 13L10 17L6 48L14 49L18 30Z" /><P fill="#5d6675" d="M46 13L54 17L58 48L50 49L46 30Z" /></>,
  "elderape-veste": () => jacket("#17191d", "#dfe64a", null, "M22 10L10 17L9 26L18 30L18 40L46 26L55 26L54 17L42 10C38 15 26 15 22 10Z"),
  "elderape-tshirt": () => <><P fill="#17191d" d={shirt} /><P fill="#dfe64a" stroke="none" d="M22.500 13L19 17V42H45V17L41.500 13C37 17 27 17 22.500 13Z" /><path stroke="#17191d" strokeWidth="2" d="M19 38H45" /><P fill="#17191d" stroke="none" d="M26 30C29 25 35 24 39 26L36 31Z" /></>,
  "obtus-tshirt": () => <><P fill="#1b1d22" d={shirt} /><path stroke="#ffef12" strokeWidth="6" d="M22 32H42" /></>,
  "obtus-polo": () => collared("#ecc52c", "#1b1d22", <><P fill="#1b1d22" d="M18 42L46 42L46 56L18 56Z" /><path stroke="#1b1d22" strokeWidth="1.800" d="M18 38.500H46" /></>, "#1b1d22"),
  "obtus-veste": () => jacket("#24272d", "#4d535c", <path stroke="#ecc52c" strokeWidth="2" d="M18 27H46" />, "M18 27L46 27L46 56L18 56Z", "#ecc52c"),
  "decathlong-veste": () => jacket("#8f979e", "#e9e7e0", null, "M22 10L10 17Q32 38 54 17L42 10C38 15 26 15 22 10Z"),
  "shiltonton-zippe": () => hoodie("#e9e0cc", "#d6cbb2", <><path stroke="#2c3d66" strokeWidth="2.400" d="M32 20V56" /><path stroke="#2c3d66" strokeWidth="3.600" d="M18 54.500H46" /></>),
  "fer-zippe": () => hoodie("#c4203a", "#a3182e", <><path stroke="#f3eee0" strokeWidth="2.200" d="M32 20V56" /><circle cx="40" cy="28" r="3" fill="none" stroke="#fff" strokeWidth="1.800" /></>),
  "petard-barres": () => <><P fill="#f3f2ee" d={shirt} /><path stroke="#4b5260" strokeWidth="2.600" d="M27 28H37M24 38H40" /><path stroke="#2f6a94" strokeWidth="2.600" d="M22 33H29" /><path stroke="#d2574a" strokeWidth="2.600" d="M35 33H42" /></>,
  carreaux: () => buttoned("#b63a33", sleeves, <path stroke="#2a1d20" strokeWidth="2.600" opacity=".75" d="M24 14V56M40 14V56M18 26H46M18 36H46M18 46H46M10 24L17 27M8 36L15 38M54 24L47 27M56 36L49 38" />),
  chemise: () => buttoned("#f4f1e8", sleeves, <path stroke="#8d9db8" strokeWidth="1.300" d="M22 14V56M26 16V56M38 16V56M42 14V56M12 20V46M52 20V46" />),
  travail: () => buttoned("#3a4a63", sleeves, <P {...thin} stroke="#8fa0b8" d="M21 28H29V37H21ZM35 28H43V37H35Z" />),
  vichy: () => buttoned("#f6f3ea", shirt, <path stroke="#4f8a5b" strokeWidth="2.600" opacity=".6" d="M21 14V56M27 16V56M37 16V56M43 14V56M18 23H46M18 30H46M18 37H46M18 44H46M18 51H46M11 21L16 27M53 21L48 27" />),
  diagonale: () => collared("#1f4f45", "#f3eee0", <P fill="#f3eee0" stroke="#e3b23c" strokeWidth="1.800" d="M18 26L46 42L46 51L18 35Z" />, "#1f4f45"),
  raye: () => <><P fill="#e8dcc0" d={sleeves} /><path stroke="#7a2f3d" strokeWidth="5" d="M18 27H46M18 38H46M18 49H46M9 27L18 29M8 40L15 41M55 27L46 29M56 40L49 41" /><P fill="none" d={sleeves} /><P fill="#f6f3ea" d="M22 10L32 20L42 10L38 7L26 7Z" /></>,
  annees90: () => <><P fill="#2e2350" d={shirt} /><path fill="#e0468a" d="M22 24L29 24L25.500 30Z" /><circle cx="39" cy="28" r="3" fill="none" stroke="#f0c93f" strokeWidth="1.800" /><P {...thin} stroke="#37b8a4" strokeWidth="2" d="M22 38L26 42L30 38L34 42" /><path fill="#f3eee0" d="M37 46A4 4 0 0 0 45 46Z" /><path fill="#f0c93f" d="M22 47L29 48L25 53Z" /><path stroke="#e0468a" strokeWidth="2" d="M38 36H44M38 39H44" /></>,
  "fede-sweat": () => hoodie("#16233f", "#f3eee0", <P stroke="none" fill="#c43136" d="M18 28L32 35L46 28L46 31L32 38L18 31Z" />),
  "emesse-sweat": () => hoodie("#1c2436", "#2a3450", <P {...thin} stroke="#f6f5f1" strokeWidth="1.8" d="M38 28L41 22L42 26L45 22L45 28M38 30L46 30" />),
  "ms-tshirt": () => <><P fill="#1c2436" d={shirt} /><P {...thin} stroke="#f6f5f1" strokeWidth="2.200" d="M24 38L28 29L31 35L35 29L35 37M24 41L41 41" /><circle cx="42" cy="39" r="3" fill="#f6f5f1" /></>,
  "elderape-polo": () => <><P fill="#4b4f57" d={shirt} /><P fill="#17191d" d="M18 27L46 27L46 56L18 56Z" /><P fill="#4b4f57" d="M22 10L32 20L42 10L38 7L26 7Z" /><P fill="#f6f5f1" stroke="none" d="M35 33C37 30 42 29 45 31L43 34Z" /></>,
  "shiltonton-polo": () => <><P fill="#a9c3e6" d={sleeves} /><P fill="#a9c3e6" d="M22 10L32 20L42 10L38 7L26 7Z" /><P {...thin} stroke="#6480b8" strokeWidth="4" d="M23 32L41 32" /><circle cx="28" cy="38" r="1.6" fill="#25408f" /><circle cx="32" cy="38" r="1.6" fill="#fff" /><circle cx="36" cy="38" r="1.6" fill="#c8303a" /></>,
  "shiltonton-chemisette": () => <><P fill="#1b1d33" d={shirt} /><P fill="#2b2e4c" d="M24 9L32 20L40 9L43 14L36 24L32 20L28 24L21 14Z" /><P {...thin} stroke="#8d93ad" d="M32 20L32 56" /><path stroke="#c8303a" strokeWidth="2" d="M29.500 23V34" /><circle cx="40" cy="30" r="3.400" fill="#f6f5f1" /></>,
  "petard-port": () => <><P fill="#f3f2ee" d={shirt} /><circle cx="32" cy="35" r="9" fill="none" stroke="#1d3350" strokeWidth="2.200" /><P {...thin} stroke="#1d3350" d="M25 37L30 31L32 26L34 31L39 37M26 40L38 40" /></>,
  "petard-sweat": () => <><P fill="#1f2f55" d={sleeves} /><P {...thin} stroke="#f6f5f1" strokeWidth="3" d="M24 33Q32 23 40 33" /></>,
  "petard-violet": () => <><P fill="#5b36a8" d={shirt} /><P fill="#f6f5f1" d="M29 30L35 30L35 45L29 45Z" /><P {...thin} stroke="#ffc940" strokeWidth="2" d="M32 30Q32 25 36 24" /></>,
  "fer-sweat": () => hoodie("#c9ccd2", "#b9bdc5", <><path stroke="#2f4391" strokeWidth="2" d="M21 34h7M21 38h7" /><path stroke="#fff" strokeWidth="2" d="M28.500 34h7M28.500 38h7" /><path stroke="#c22a35" strokeWidth="2" d="M36 34h7M36 38h7" /></>),
  "obtus-doudoune": () => <><P fill="#e8e2d2" d={sleeves} /><P fill="#23272e" d="M23 9L17 18L18 56L46 56L47 18L41 9Z" /><P {...thin} stroke="#6b7280" d="M18 25L46 25M18 33L46 33M18 41L46 41M18 49L46 49" /><path stroke="#c8333a" strokeWidth="2.6" d="M32 10V56" /></>,
  calanque: c => topClub(c,"#fbefca",false),
  mistral: () => topClub("#fff","#c43136",true),
  archipel: c => topClub(c,"#142844",true),
  minuit: () => topClub("#162337","#e9b84a",true),
  polo: (c) => <><P fill={c} d={shirt} /><P fill="#fff" d="M22 10L32 20L42 10L38 7L26 7Z" /><P {...thin} d="M32 20L32 29" /></>,
  tshirt: (c) => <P fill={c} d={shirt} />,
  marcel: (c) => tank("#f3f2ee", <P fill="none" stroke={c} strokeWidth="3" d="M26 9C26 20 38 20 38 9M20 12C20 21 18 24 16 26M44 12C44 21 46 24 48 26" />),
  "petard-marcel": () => tank("#4b2f7d", <P fill="#f6f5f1" d="M29.500 30L34.500 30L34.500 43L29.500 43Z" />),
  "elderape-marcel": () => tank("#dfe64a", <><P fill="#17191d" stroke="none" d="M16 42H48V56H16Z" /><P fill="#17191d" stroke="none" d="M25 33C29 28 36 27 40 29L36 34Z" /></>),
  "fede-marcel": () => tank("#16233f", <><path stroke="#c43136" strokeWidth="4" d="M16 39H48" /><path stroke="#f3eee0" strokeWidth="2" d="M16 42.500H48" /></>),
  "ms-zip": () => collared("#f6f5f1", "#1c2436", <><P fill="#1c2436" stroke="none" d="M19 14H45V24L19 34Z" />{zipDown("#cfd2d6")}</>, "#1c2436"),
  "obtus-zip": () => collared("#c8333a", "#1b1d22", <><P fill="#1b1d22" stroke="none" d="M19 40H45V55H19Z" /><path stroke="#f6f5f1" strokeWidth="1.800" d="M19 39H45" />{zipDown("#ecc52c")}</>, "#1b1d22"),
  "elderape-zip": () => collared("#eceae4", "#17191d", <><P fill="#dfe64a" stroke="#17191d" strokeWidth="1.600" d="M19 26L45 40V49L19 35Z" />{zipDown("#17191d")}</>, "#17191d"),
  "fer-gilet": () => gilet("#3a3d43", "#c4203a", "#c4203a"),
  "fede-gilet": () => gilet("#16233f", "#f3eee0", "#c43136"),
  "shiltonton-gilet": () => gilet("#d9c7a3", "#f4f1e8", "#2c3d66"),
  mariniere: (c) => <><P fill="#fff" d={sleeves} /><g stroke={c} strokeWidth="3" fill="none"><path d="M18 24L46 24M18 31L46 31M18 38L46 38M18 45L46 45M18 52L46 52M9 28L17 30M8 36L16 38M7 43L15 45M55 28L47 30M56 36L48 38M57 43L49 45" /></g><P {...thin} strokeWidth="2.200" d={sleeves} /></>,
  fleurs: (c) => <><P fill={c} d={shirt} /><g fill="#fff"><path d="M24 26l3 2 3-2-1 4 2 3-4 0-2 3-1-4-3-2 3-1zM38 40l3 2 3-2-1 4 2 3-4 0-2 3-1-4-3-2 3-1zM23 45l2 1 2-1-1 3 1 2-3 0-1 2-1-3-2-1 2-1zM40 24l2 1 2-1-1 3 1 2-3 0-1 2-1-3-2-1 2-1z" /></g><P fill="#fff" d="M24 9L32 20L40 9L43 14L36 24L32 20L28 24L21 14Z" /></>,
  survet: (c) => <><P fill={c} d={sleeves} /><P {...thin} stroke="#fff" strokeWidth="2.600" d="M15 18L11 46M49 18L53 46" /><P fill="#fff" d="M25 8L39 8L39 15L25 15Z" /><P {...thin} d="M32 15L32 56" /></>,
  retro: (c) => <><P fill={c} d={shirt} /><P fill="#fff" stroke="none" d="M19 28L45 28L45 38L19 38Z" /><text x="32" y="51" textAnchor="middle" fontSize="12" fontFamily="var(--display)" fill="#fff">13</text><P {...thin} strokeWidth="2.200" d={shirt} /></>,
  costume: (c) => <><P fill={c} d={sleeves} /><P fill="#fff" d="M25 9L32 34L39 9C36 13 28 13 25 9Z" /><P fill={ink} d="M32 16L27 13L27 20ZM32 16L37 13L37 20Z" strokeWidth="1" /><P {...thin} d="M25 9L22 22L32 36L42 22L39 9M32 36L32 56" /></>,
  peignoir: (c) => <><P fill={c} d="M22 8L8 18L5 46L14 47L17 32L15 61L49 61L47 32L50 47L59 46L56 18L42 8Z" /><P fill="#fff" d="M22 8L32 34L42 8L47 12L34 40L30 40L17 12Z" /><P fill="#ffca1c" d="M17 39L47 39L47 45L17 45Z" /></>,
};
const stripe = (colour, d, wide = 2.6) => <path stroke={colour} strokeWidth={wide} d={d} />;
const skirt = "M20 9L44 9L54 46C44 51 20 51 10 46Z";
const legs = (end, wide = 0) => `M17 8L47 8L${50 + wide} ${end}L${35 - wide} ${end}L32 24L${29 + wide} ${end}L${14 - wide} ${end}Z`;
const short = (base, mark) => <><P fill={base} d={legs(36, 2)} />{mark}<P fill="none" d={legs(36, 2)} /></>;
const bottoms = {
  bermuda: (c) => <><P fill={c} d={legs(44)} /><P {...thin} d="M17 14L47 14M15 39L28 39M36 39L49 39" /></>,
  short: (c) => <><P fill={c} d={legs(34, 1)} /><P {...thin} d="M17 14L47 14" /></>,
  jean: (c) => <><P fill={c} d={legs(60)} /><P {...thin} stroke="#f0b04a" d="M18 13L46 13M20 14C20 20 24 21 27 20M44 14C44 20 40 21 37 20" /></>,
  "jupe-fleurs": () => <><P fill="#f1e6cf" d={skirt} /><g fill="#c9543f"><path d="M22 22c3-4 6-4 8 0-3-1-5-1-8 0zM35 31c3-4 6-4 8 0-3-1-5-1-8 0zM18 40c3-4 5-4 7 0-2-1-4-1-7 0z" /></g><P {...thin} stroke="#5f8a5a" d="M26 23L25 28M39 32L38 37M38 17L41 20" /></>,
  "fede-short": () => short("#16233f", stripe("#c43136", "M19 11L15 34M45 11L49 34")),
  "ms-short": () => short("#f6f5f1", stripe("#1c2436", "M14 30L30 30M35 30L50 30")),
  "elderape-short": () => short("#dfe64a", stripe("#17191d", "M18 11L14 34M46 11L50 34", 5)),
  "rayures-bain": () => short("#f3eee0", stripe("#8c2f3e", "M21 10L18 34M27 10L25 34M37 10L39 34M43 10L46 34")),
  "ms-bermuda": () => <><P fill="#a9adb3" d={legs(44)} /><path stroke="#1c2436" strokeWidth="3" d="M15 42H29M36 42H49" /></>,
  "obtus-bermuda": () => <><P fill="#2b2e34" d={legs(44)} /><P fill="#ecc52c" d="M20 18H28V27H20ZM37 18H45V27H37Z" /></>,
  "fer-bermuda": () => <><P fill="#a3182e" d={legs(44)} /><path stroke="#1b1c20" strokeWidth="4" d="M19 11L16.500 43M45 11L47.500 43" /><circle cx="39" cy="33" r="3.500" fill="none" stroke="#fff" strokeWidth="1.800" /></>,
  "madras": () => <><P fill="#e6d5a8" d={legs(44)} /><path stroke="#4f8a6b" strokeWidth="2.600" opacity=".7" d="M17 20H47M16 32H29M36 32H48M22 9L20 43M42 9L44 43" /><path stroke="#b5523f" strokeWidth="1.500" d="M17 25H47M16 38H29M36 38H48M27 9L25 43M37 9L39 43" /></>,
  "decathlong-jogging": () => <><P fill="#747b83" d={legs(60, -1)} /><path stroke="#e9e7e0" strokeWidth="2" d="M20 11L18 57M44 11L46 57" /><path stroke="#3a3f47" strokeWidth="4" d="M15.500 57H28M36 57H48.500" /></>,
  "petard-jogging": () => <><P fill="#4b2f7d" d={legs(60, -1)} /><path stroke="#ffc940" strokeWidth="2" d="M19 11L16.500 57M45 11L47.500 57" /><P fill="#f6f5f1" d="M39 24L43 24L43 33L39 33Z" /></>,
  "shiltonton-pantalon": () => <><P fill="#e9e0cc" d={legs(60)} /><path stroke="#2c3d66" strokeWidth="2.200" d="M19 11L16 58M45 11L48 58" /><path stroke="#c22a35" strokeWidth="1.600" d="M15 55H28M36 55H49" /></>,
  "mariage": () => <><P fill="#34373f" d={legs(60)} /><path stroke="#c9cbd2" strokeWidth="1.200" d="M20 10L17 58M24 10L21 58M28 10L25 58M44 10L47 58M40 10L43 58M36 10L39 58" /></>,
  "cuistot": () => <><P fill="#f3f1ea" d={legs(60)} /><path stroke="#23272e" strokeWidth="2.600" strokeDasharray="2.600 2.600" d="M19 14H46M18 20H46M18 26H47M17 32H29M35 32H47M17 38H29M36 38H48M16 44H28M36 44H48M16 50H28M36 50H49M15 56H28M36 56H49" /></>,
  "peintre": () => <><P fill="#ebe7dc" d={legs(60)} /><circle cx="22" cy="20" r="2.600" fill="#5f8a5a" /><circle cx="41" cy="26" r="3" fill="#c9543f" /><circle cx="24" cy="38" r="2" fill="#e3b23c" /><circle cx="43" cy="44" r="2.200" fill="#3f7f8a" /><circle cx="20" cy="50" r="1.800" fill="#6a4a7d" /></>,
  "rapiece": () => <><P fill="#46536a" d={legs(60)} /><P fill="#8f2a2c" d="M37 33L46 32L47 42L38 43Z" /><P fill="#c8b48a" d="M19 20L26 20L26 28L19 28Z" /></>,
  "chasseur": () => <><P fill="#7a7753" d={legs(60, 2)} /><path fill="#4c5538" d="M19 14q6-3 9 1t-4 4-5-5zM39 22q5-3 7 1t-3 5-4-6zM17 38q6-3 8 1t-3 5-5-6zM39 46q5-3 7 1t-3 5-4-6z" /><path fill="#3a3527" d="M38 12q4-2 5 1t-3 3-2-4zM20 27q4-2 5 1t-3 3-2-4zM42 36q4-2 5 1t-3 3-2-4z" /></>,
  "ms-jupe": () => <><P fill="#f6f5f1" d={skirt} /><P {...thin} stroke="#a9adb3" d="M24 14L19 47M29 14L27 49M35 14L37 49M40 14L45 47" /><path stroke="#1c2436" strokeWidth="2.600" fill="none" d="M11 43C22 47 42 47 53 43" /></>,
  "jupe-jean": () => <><P fill="#4d5d78" d={skirt} /><P {...thin} stroke="#d99a4e" d="M20 14H44M32 14V49M11.500 43C22 47 42 47 52.500 43" /></>,
  "fede-jupe": () => <><P fill="#16233f" d={skirt} /><path stroke="#c43136" strokeWidth="3" fill="none" d="M12 39C22 43 42 43 52 39" /><path stroke="#f3eee0" strokeWidth="1.800" fill="none" d="M11 42.500C22 46.500 42 46.500 53 42.500" /></>,
  kilt: () => <><P fill="#8f2a2c" d={skirt} /><path stroke="#16233f" strokeWidth="3.200" opacity=".8" fill="none" d="M17 22H47M13 36H51M26 9L22 49M38 9L42 49" /><path stroke="#e9c24a" strokeWidth="1.200" fill="none" d="M15 29H49M32 9V50" /><P fill="none" d={skirt} /></>,
  jupe: (c) => <><P fill={c} d={skirt} /><P {...thin} d="M20 15L44 15M25 16L20 48M39 16L44 48M32 16L32 49" /></>,
  toile: (c) => <><P fill={c} d={legs(60)} /><P {...thin} d="M17 14L47 14M23 24L21 58M41 24L43 58" /></>,
  bain: () => <><P fill="#1f5b52" d={legs(38, 2)} /><g fill="#f3b7a4"><path d="M20 22c3-4 6-4 8 0-3-1-5-1-8 0zM37 27c3-4 6-4 8 0-3-1-5-1-8 0zM19 33c3-4 5-4 7 0-2-1-4-1-7 0z" /></g><P {...thin} stroke="#fff" d="M31 9L29 17M33 9L35 17" /></>,
  survet: () => <><P fill="#16233f" d={legs(60, -1)} /><P {...thin} stroke="#fff" strokeWidth="2.800" d="M19 11L16.500 57M45 11L47.500 57" /></>,
  "decathlong-short": () => <><P fill="#3a3f47" d={legs(36, 2)} /><P fill="#e9e7e0" d="M13 30C18 27 22 33 28 30L28 36L12 36ZM36 30C42 27 46 33 51 30L52 36L33 36Z" /><P {...thin} stroke="#fff" d="M17 14L47 14" /></>,
  "ms-jogging": () => <><P fill="#1c2436" d={legs(60, -1)} /><P {...thin} stroke="#8d97a8" strokeWidth="2.600" d="M19 11L16.500 57M45 11L47.500 57" /><P {...thin} stroke="#fff" strokeWidth="2" d="M36 27L38 20L40 25L42 20L44 27" /></>,
  cargo: () => <><P fill="#6b6f4c" d={legs(60, 2)} /><P fill="#7f8460" stroke={dark} strokeWidth="1.500" d="M12 29L22 29L21 43L11 43ZM42 29L52 29L53 43L43 43Z" /><P {...thin} stroke={dark} d="M12 33L22 33M42 33L52 33" /></>,
  "obtus-short": () => <><P fill="#17191d" d={legs(36, 2)} /><P {...thin} stroke="#c22a35" strokeWidth="3" d="M19 11L15 34M45 11L49 34" /><P fill="#ffd400" d="M36 27L44 27L44 31L36 31Z" /></>,
  "petard-bermuda": () => <><P fill="#5b36a8" d={legs(44)} /><P fill="#f6f5f1" d="M39 28L44 28L44 39L39 39Z" /><P {...thin} stroke="#ffc940" strokeWidth="2" d="M41.500 28Q41 23 45 22" /></>,
  "elderape-pantalon": () => <><P fill="#17191d" d={legs(60, -1)} /><P fill="#dfe64a" d="M18 26L22 34L19 40L23 48L16 56L15 40ZM46 26L42 34L45 40L41 48L48 56L49 40Z" /></>,
  "fede-bermuda": () => <><P fill="#17191d" d={legs(44)} /><P {...thin} stroke="#fff" d="M19 10L16 42M45 10L48 42" /><P fill="#16233f" stroke="#ffd16c" strokeWidth="1.500" d="M37 32L44 32L44 37L40.500 41L37 37Z" /></>,
  "fer-jogging": () => <><P fill="#1b1c20" d={legs(60, -1)} /><circle cx="40" cy="26" r="4.500" fill="none" stroke="#c22a35" strokeWidth="2.200" /><P {...thin} stroke="#c22a35" strokeWidth="2" d="M36 34L45 34" /></>,
  "obtus-survet": () => <><P fill="#17191d" d={legs(60, -1)} /><P {...thin} stroke="#c22a35" strokeWidth="2.400" d="M20 11L18 32M44 11L46 32M14 47L20 45M50 47L44 45" /><P {...thin} stroke="#fff" strokeWidth="2.400" d="M14 52L20 50M50 52L44 50" /><P fill="#ffd400" d="M36 21L42 21L42 25L36 25Z" /></>,
  "fede-pantalon": () => <><P fill="#16233f" d={legs(60, -1)} /><P {...thin} stroke="#c22a35" strokeWidth="2" d="M18.500 11L16 57M45.500 11L48 57" /><P {...thin} stroke="#fff" strokeWidth="2" d="M20.500 11L18 57M43.500 11L46 57" /><P fill="#fff" stroke="#ffd16c" strokeWidth="1.500" d="M35 20L41 20L41 25L38 28L35 25Z" /></>,
  "shiltonton-bermuda": () => <><P fill="#d9c7a3" d={legs(44)} /><P {...thin} stroke="#5f83cf" strokeWidth="2" d="M15 39L28 39M36 39L49 39" /><P {...thin} stroke="#c22a35" strokeWidth="2" d="M15 42L28 42M36 42L49 42" /><P {...thin} d="M17 14L47 14M23 16L23 34M41 16L41 34" /></>,
  velours: (c) => <><P fill={c} d={legs(60, 1)} /><P {...thin} stroke={dark} d="M21 10L18 58M25 10L22 58M39 10L42 58M43 10L46 58M29 10L26 50M35 10L38 50" /></>,
};
const sole = <P fill="#fff" d="M7 47L57 47C58 52 56 54 53 54L10 54C7 54 6 51 7 47Z" />;
const high = (c, laces, more) => <>{sole}<P fill={c} d="M8 47L8 12L27 11L28 24L40 35C48 37 56 39 57 47Z" /><P fill="#fff" d="M45 36C52 38 56 41 57 47L43 47Z" /><P {...thin} stroke={laces} strokeWidth="2.400" d="M22 17L29 15M23 24L30 21M28 31L34 26" />{more}</>;
const run = (c, laces, side) => <><P fill="#fff" d="M4 45L56 47C60 49 59 54 54 54L12 54C6 54 3 50 4 45Z" /><P fill={c} d="M6 46L7 26C13 30 20 27 24 21L39 34C48 36 56 39 57 47Z" /><P {...thin} stroke={side} strokeWidth="3.400" d="M13 41C22 42 28 36 34 42C40 46 46 43 50 42" /><P {...thin} stroke={laces} strokeWidth="2.200" d="M25 31L30 26M30 35L35 30" /></>;
const shoes = {
  "ms-claquettes": () => <>{shoes.claquettes("#f6f5f1")}<P {...thin} stroke="#16233f" strokeWidth="2.4" d="M32 38L46 38" /></>,
  "decathlong-claquettes": () => <>{shoes.claquettes("#8f979e")}<P {...thin} stroke="#fff" strokeWidth="2.4" d="M33 38L45 38" /></>,
  marinieres: () => <>{shoes.espadrilles("#f3eee0")}<P {...thin} stroke="#16233f" strokeWidth="2.4" d="M14 35L14 45M20 37L20 45M26 37L26 45M32 36L32 45M38 35L38 45M44 36L44 45M50 39L50 45" /></>,
  lavande: () => <>{shoes.espadrilles("#9a86b8")}<P fill="#5f7a4a" d="M41 34C49 35 56 39 57 46L43 46Z" /></>,
  "elderape-claquettes": () => <>{shoes.claquettes("#dfe64a")}<P {...thin} stroke="#17191d" strokeWidth="2.4" d="M33 38Q39 33 45 37" /></>,
  "fede-course": () => run("#f6f5f1", "#16233f", "#c22a35"),
  "petard-baskets": () => <>{shoes.baskets("#5b36a8")}<P {...thin} stroke="#ffc940" strokeWidth="2.4" d="M17 43L24 36M25 32L30 27M30 36L35 31" /></>,
  "ms-baskets": () => <>{shoes.baskets("#f6f5f1")}<P {...thin} stroke="#16233f" strokeWidth="2.4" d="M15 43L18 36L22 40L26 36L29 43" /></>,
  "charentaises-tata": () => shoes.charentaises("#7a5a8e"),
  "obtus-montantes": () => high("#22252b", "#ecc52c", <P {...thin} stroke="#ecc52c" strokeWidth="3.2" d="M13 38L26 38" />),
  "obtus-course": () => run("#22252b", "#ecc52c", "#ecc52c"),
  "daim-framboise": () => <>{shoes.mocassins("#a63a5a")}<P fill="#8c2f4b" d="M25 33L36 37L34 41L24 37Z" /></>,
  "peintre-baskets": () => <>{shoes.baskets("#e9e6dc")}<circle cx="15" cy="34" r="2.2" fill="#5f8a5a" /><circle cx="38" cy="41" r="2.2" fill="#5f8a5a" /><circle cx="21" cy="41" r="1.8" fill="#c9543f" /><circle cx="47" cy="43" r="1.8" fill="#c9543f" /><circle cx="28" cy="42" r="1.8" fill="#e3b23c" /><circle cx="14" cy="43" r="1.8" fill="#e3b23c" /></>,
  "elderape-baskets": () => <>{shoes.baskets("#2b2e34")}<P {...thin} stroke="#dfe64a" strokeWidth="2.4" d="M14 43Q24 33 38 43" /></>,
  vernies: () => <>{shoes.mocassins("#1b1a1f")}<P fill="#3a3740" d="M25 33L36 37L34 41L24 37Z" /><P {...thin} stroke="#fff" strokeWidth="1.8" d="M45 41Q51 42 53 45" /></>,
  "fer-course": () => run("#a3182e", "#fff", "#1b1c20"),
  "shiltonton-baskets": () => <>{shoes.baskets("#f1ead9")}<P fill="#2c3d66" d="M8 46L9 27L16 28L16 46Z" /><P {...thin} stroke="#a9713f" strokeWidth="2.4" d="M25 32L30 27M30 36L35 31" /></>,
  leopard: () => high("#d3a663", "#17191d", <><circle cx="13" cy="20" r="2.2" fill="#2a1c14" /><circle cx="21" cy="27" r="2.2" fill="#2a1c14" /><circle cx="13" cy="34" r="2.2" fill="#2a1c14" /><circle cx="23" cy="38" r="2.2" fill="#2a1c14" /><circle cx="33" cy="41" r="2.2" fill="#2a1c14" /><circle cx="17" cy="42" r="2.2" fill="#2a1c14" /></>),
  bouliste: () => <>{shoes.espadrilles("#143463")}<circle cx="18" cy="31" r="6" fill="#ff9a22"/><rect x="11" y="33" width="14" height="10" rx="2" fill="#2261a7" stroke="#ffdb9a"/></>,
  montantes: (c) => high(c, "#fff", <circle cx="17" cy="26" r="4" fill="#fff" stroke={ink} strokeWidth="1.500" />),
  "petard-montantes": () => high("#5b36a8", "#fff", <P {...thin} stroke="#fff" strokeWidth="2.400" d="M13 34L20 27M18 22L22 20" />),
  "fer-montantes": () => high("#2a2b2f", "#c22a35", <circle cx="17" cy="30" r="4.500" fill="none" stroke="#c22a35" strokeWidth="2.200" />),
  salle: () => <>{shoes.baskets("#e9e4d6")}<P {...thin} stroke="#3a6b52" strokeWidth="3" d="M19 45L25 34M26 45L32 38" /></>,
  "fede-baskets": () => <>{shoes.baskets("#fff")}<P {...thin} stroke="#16233f" strokeWidth="3" d="M20 45L26 33" /><P {...thin} stroke="#c22a35" strokeWidth="3" d="M26 45L31 37" /></>,
  "decathlong-marche": () => run("#8f979e", "#e9e7e0", "#3a3f47"),
  "ms-course": () => run("#16233f", "#fff", "#5d6675"),
  "elderape-course": () => run("#24262b", "#dfe64a", "#dfe64a"),
  fluo: () => run("#e85fa0", "#f2e14c", "#4fc3a1"),
  catalanes: () => <>{shoes.espadrilles("#e8b93c")}<P {...thin} stroke="#c22a35" strokeWidth="2.600" d="M14 35L14 45M22 37L22 45M31 36L31 45M40 35L40 45M49 38L49 45" /></>,
  "shiltonton-espadrilles": () => <>{shoes.espadrilles("#efe4cb")}<P fill="#4a5f94" d="M41 34C49 35 56 39 57 46L43 46Z" /></>,
  bicolores: () => <>{shoes.mocassins("#24232a")}<P fill="#f1ead9" d="M29 32C36 33 42 36 47 39L43 43C36 42 30 38 29 32Z" /></>,
  "shiltonton-mocassins": () => <>{shoes.mocassins("#2c3d66")}<P fill="#a9713f" d="M25 33L36 37L34 41L24 37Z" /></>,
  "obtus-claquettes": () => <>{shoes.claquettes("#24262b")}<P {...thin} stroke="#fff" strokeWidth="2.600" d="M32 38L46 38" /></>,
  "petard-claquettes": () => <>{shoes.claquettes("#5b36a8")}<P {...thin} stroke="#fff" strokeWidth="2.600" d="M34 41L41 35M43 34L46 32" /></>,
  obtus: () => <>{shoes.baskets("#191921")}<text x="12" y="43" fill="white" fontWeight="bold" fontSize="7">OBTUS</text></>,
  baskets: (c) => <>{sole}<P fill={c} d="M8 47L9 26C14 29 20 28 24 22L38 35C46 37 56 38 57 47Z" /><P {...thin} d="M25 32L30 27M30 36L35 31" /></>,
  espadrilles: (c) => <><P fill="#e2c07c" d="M6 46L58 46C59 52 57 54 54 54L10 54C7 54 5 51 6 46Z" /><P fill={c} d="M7 46L8 32C14 34 22 38 30 35C42 32 56 36 57 46Z" /><P {...thin} strokeDasharray="1.500 3.500" d="M9 50L56 50" /></>,
  claquettes: (c = "#2b4f7c") => <><P fill={ink} d="M6 45C20 43 44 43 58 45C60 51 57 54 53 54L11 54C6 54 4 50 6 45Z" /><P fill={c} d="M24 45C24 32 34 28 44 32C51 35 54 40 54 45Z" /></>,
  mocassins: (c = "#6b3d22") => <><P fill={ink} d="M7 48L57 48L56 53L9 53Z" /><P fill={c} d="M7 48L9 28C16 32 22 32 27 29C36 31 42 34 48 37C55 40 57 44 57 48Z" /><P {...thin} d="M27 29C28 36 36 39 45 36" /><P fill="#ffca1c" d="M25 33L36 37L34 41L24 37Z" /></>,
  sandales: (c = "#7a4a28") => <><P fill="#9b7040" d="M6 47L58 47C59 52 57 54 54 54L10 54C6 54 5 51 6 47Z" /><P fill="none" stroke={ink} strokeWidth="8" d="M12 45C11 36 13 30 18 26M28 45C31 37 34 34 38 45M44 45C46 39 50 39 53 45" /><P fill="none" stroke={c} strokeWidth="4.500" d="M12 45C11 36 13 30 18 26M28 45C31 37 34 34 38 45M44 45C46 39 50 39 53 45" /></>,
  charentaises: (c = "#8e2f2f") => <><P fill="#f3e9d2" d="M7 48L57 48C57 53 55 54 52 54L11 54C8 54 6 52 7 48Z" /><P fill={c} d="M7 48L7 32C12 26 20 28 24 34C34 30 56 33 57 48Z" /><P {...thin} d="M31 33L35 47M40 33L45 47M49 36L53 46M26 40L56 41" /><P fill="#f3e9d2" d="M6 34C10 26 20 26 25 34C19 37 12 37 6 34Z" /></>,
  palmes: (c) => <><P fill={c} d="M5 52C4 40 8 30 18 28C24 30 26 36 32 39L60 45C62 49 61 53 57 54L10 54Z" /><P {...thin} d="M30 44L57 49M27 49L50 52M9 40C14 38 20 39 24 43" /></>,
};
const sock = (top) => `M24 ${top}L42 ${top}L42 40C48 43 55 44 55 50C55 54 52 56 48 56L30 56C25 56 24 52 24 47Z`;
// What is drawn on a sock, kept inside its outline.
function Knit({ top, base, children }) {
  const id = useId();
  return (
    <>
      <clipPath id={id}><path d={sock(top)} /></clipPath>
      <P fill={base} d={sock(top)} />
      <g clipPath={`url(#${id})`}>{children}</g>
      <P fill="none" d={sock(top)} />
    </>
  );
}
const socks = {
  "decathlong-chaussettes": () => <Knit top={24} base="#8f979e"><path stroke="#3a3f47" strokeWidth="3" d="M25 30L41 30" /><path stroke="#fff" strokeWidth="2.400" d="M28 38H38" /></Knit>,
  cochonnets: () => <Knit top={8} base="#2f5a45"><circle cx="29" cy="20" r="2.800" fill="#c3c9ce" /><circle cx="37" cy="25" r="2.800" fill="#c3c9ce" /><circle cx="29" cy="31" r="2.800" fill="#c3c9ce" /><circle cx="37" cy="37" r="2.800" fill="#c3c9ce" /><circle cx="31" cy="43" r="2.800" fill="#c3c9ce" /><circle cx="44" cy="47" r="2.800" fill="#c3c9ce" /><path stroke="#c9803c" strokeWidth="2.400" strokeLinecap="round" d="M37 19h.1M29 25.500h.1M37 31h.1M30 37h.1" /></Knit>,
  laine: () => <Knit top={8} base="#8d7f6c"><path stroke="#5a3f2c" strokeWidth="4" d="M25 15L41 15" /><path stroke="#f3eee0" strokeWidth="2" d="M25 20L41 20" /></Knit>,
  olives: () => <Knit top={8} base="#f3eee0"><ellipse cx="29" cy="20" rx="2.200" ry="3" fill="#5f6f35" /><ellipse cx="37" cy="25" rx="2.200" ry="3" fill="#5f6f35" /><ellipse cx="29" cy="31" rx="2.200" ry="3" fill="#5f6f35" /><ellipse cx="37" cy="37" rx="2.200" ry="3" fill="#5f6f35" /><ellipse cx="31" cy="43" rx="2.200" ry="3" fill="#5f6f35" /><ellipse cx="44" cy="47" rx="2.200" ry="3" fill="#5f6f35" /></Knit>,
  citrons: () => <Knit top={8} base="#3a7f78"><ellipse cx="29" cy="20" rx="3.200" ry="2.300" fill="#f0cf3f" /><ellipse cx="37" cy="25" rx="3.200" ry="2.300" fill="#f0cf3f" /><ellipse cx="29" cy="31" rx="3.200" ry="2.300" fill="#f0cf3f" /><ellipse cx="37" cy="37" rx="3.200" ry="2.300" fill="#f0cf3f" /><ellipse cx="31" cy="43" rx="3.200" ry="2.300" fill="#f0cf3f" /><ellipse cx="44" cy="47" rx="3.200" ry="2.300" fill="#f0cf3f" /></Knit>,
  "elderape-chaussettes": () => <Knit top={8} base="#1b1d22"><path stroke="#dfe64a" strokeWidth="5" d="M25 16L41 16" /><path stroke="#fff" strokeWidth="2.400" d="M28 31L38 28" /></Knit>,
  damier: () => <Knit top={8} base="#f3eee0"><path fill="#17191d" d="M24 14h6v6h-6zM36 14h6v6h-6zM30 20h6v6h-6zM24 26h6v6h-6zM36 26h6v6h-6zM30 32h6v6h-6zM24 38h6v6h-6zM36 38h6v6h-6zM30 44h6v6h-6zM42 44h6v6h-6z" /></Knit>,
  noel: () => <Knit top={8} base="#a3222e"><path fill="#f3eee0" d="M33 18l6 9h-4l5 8H26l5-8h-4z" /><path stroke="#f3eee0" strokeWidth="2" strokeDasharray="2 2" d="M25 14H41M25 40H42" /></Knit>,
  "shiltonton-chaussettes": () => <Knit top={8} base="#e9e0cc"><path stroke="#2c3d66" strokeWidth="3" d="M25 15L41 15" /><path stroke="#c22a35" strokeWidth="1.6" d="M25 19L41 19" /><path stroke="#2c3d66" strokeWidth="1.800" d="M28 30H38" /></Knit>,
  "obtus-hautes": () => <Knit top={8} base="#1b1d22"><path stroke="#ecc52c" strokeWidth="2.2" d="M25 14L41 14M25 19L41 19M25 24L41 24" /><path stroke="#ecc52c" strokeWidth="3" d="M28 34H38" /></Knit>,
  "fede-blanches": () => <Knit top={8} base="#f6f5f1"><path stroke="#16233f" strokeWidth="3" d="M25 15L41 15" /><path stroke="#c22a35" strokeWidth="1.8" d="M25 19L41 19" /><path fill="#16233f" stroke="#ffd16c" strokeWidth="1.500" d="M29 26h8v6l-4 4-4-4z" /></Knit>,
  sardines: () => <Knit top={8} base="#16233f"><path fill="#b9c6cf" d="M27 17q4-3 8 0l2-1.500v3l-2-1.500q-4 3-8 0z" /><path fill="#b9c6cf" d="M32 24q4-3 8 0l2-1.500v3l-2-1.500q-4 3-8 0z" /><path fill="#b9c6cf" d="M27 31q4-3 8 0l2-1.500v3l-2-1.500q-4 3-8 0z" /><path fill="#b9c6cf" d="M32 38q4-3 8 0l2-1.500v3l-2-1.500q-4 3-8 0z" /><path fill="#b9c6cf" d="M34 47q4-3 8 0l2-1.500v3l-2-1.500q-4 3-8 0z" /></Knit>,
  "ms-hautes": () => <Knit top={8} base="#16233f"><path stroke="#fff" strokeWidth="2.4" d="M25 15L41 15M25 20L41 20" /><path stroke="#fff" strokeWidth="2" fill="none" d="M28 34L30 28L33 32L36 28L38 34" /></Knit>,
  "fer-chaussettes": () => <Knit top={24} base="#a3182e"><path stroke="#17191d" strokeWidth="3" d="M25 30L41 30" /><circle cx="33" cy="39" r="3.200" fill="none" stroke="#fff" strokeWidth="1.800" /></Knit>,
  arbitre: () => <Knit top={8} base="#f6f5f1"><path stroke="#17191d" strokeWidth="2.600" d="M27 8V56M33 8V56M39 8V56M46 40V56" /></Knit>,
  flammes: () => <Knit top={8} base="#1b1d22"><path fill="#c22a35" d="M24 56V32l4 6 3-14 4 14 5-9 3 14 12 6v8z" /><path fill="#f0b83a" d="M24 56V44l4 3 4-9 4 9 5-4 4 6 9 2v6z" /></Knit>,
  trouees: () => <Knit top={8} base="#d9d2c0"><ellipse cx="30" cy="22" rx="2.800" ry="3.600" fill="#c08a68" /><ellipse cx="37" cy="40" rx="2.200" ry="2.800" fill="#c08a68" /><path stroke="#a8493b" strokeWidth="1.200" d="M34 28v7M36.500 28v7M39 28v7M33 30h7.500M33 33h7.500" /></Knit>,
  cigales: () => <Knit top={8} base="#d8c493"><path fill="#5a4a2c" d="M29 16l4 7-4-1.500-4 1.500z" /><path fill="#5a4a2c" d="M37 21l4 7-4-1.500-4 1.500z" /><path fill="#5a4a2c" d="M29 27l4 7-4-1.500-4 1.500z" /><path fill="#5a4a2c" d="M37 33l4 7-4-1.500-4 1.500z" /><path fill="#5a4a2c" d="M31 39l4 7-4-1.500-4 1.500z" /></Knit>,
  basses: (c) => <P fill={c} d={sock(32)} />,
  hautes: (c) => <><P fill={c} d={sock(8)} /><P {...thin} d="M24 14L42 14" /></>,
  rayees: () => <><P fill="#fff" d={sock(12)} /><g stroke="#c22a35" strokeWidth="4"><path d="M25 19L41 19M25 27L41 27M25 35L41 35" /></g><P {...thin} strokeWidth="2.200" d={sock(12)} /></>,
  socquettes: (c) => <P fill={c} d={sock(39)} />,
  losanges: () => <><P fill="#6d7350" d={sock(8)} /><P fill="#a8493b" stroke="#d9c7a3" strokeWidth="1.500" d="M33 13L39 21L33 29L27 21ZM33 29L39 37L33 45L27 37Z" /></>,
  "ms-chaussettes": () => <><P fill="#fff" d={sock(24)} /><P {...thin} stroke="#16233f" strokeWidth="2.400" d="M28 38L30 32L33 36L36 32L38 38" /></>,
  "obtus-chaussettes": () => <><P fill="#22252b" d={sock(24)} /><P {...thin} stroke="#c22a35" strokeWidth="2.600" d="M25 30L41 30" /><P {...thin} stroke="#fff" strokeWidth="2.600" d="M28 38L38 38" /></>,
  "fede-chaussettes": () => <><P fill="#16233f" d={sock(8)} /><P {...thin} stroke="#c22a35" strokeWidth="2.600" d="M25 15L41 15" /><P {...thin} stroke="#fff" strokeWidth="2.600" d="M25 19L41 19" /><P fill="#fff" stroke="#ffd16c" strokeWidth="1.500" d="M29 26L37 26L37 32L33 36L29 32Z" /></>,
  "petard-chaussettes": () => <><P fill="#f3eee0" d={sock(8)} /><P {...thin} stroke="#5b36a8" strokeWidth="3.600" d="M25 15L41 15M30 34L36 27" /></>,
  depareillees: () => <><g transform="translate(-16 -4) scale(.92)"><P fill="#e06a9a" d={sock(14)} /></g><g transform="translate(8 4) scale(.92)"><P fill="#3f8f7a" d={sock(14)} /><P {...thin} stroke="#f0c94a" d="M25 21L41 21M25 29L41 29" /></g></>,
};
const chainTo = (y) => <><path d={`M10 5C12 18 22 ${y} 32 ${y}C42 ${y} 52 18 54 5`} fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" /><path d={`M10 5C12 18 22 ${y} 32 ${y}C42 ${y} 52 18 54 5`} fill="none" stroke="#ffca1c" strokeWidth="2.800" /></>;
const neck = {
  serviette: <P fill="#fff" d="M18 8C24 20 40 20 46 8L53 12L50 54L38 54L38 26C34 28 30 28 26 26L26 54L14 54L11 12Z" />,
  foulard: <><P fill="#d2222c" d="M12 20C22 30 42 30 52 20L54 28C42 38 22 38 10 28Z" /><P fill="#d2222c" d="M29 33L37 33L44 54L34 48L25 56Z" /></>,
  sifflet: <><P {...thin} strokeWidth="2.800" d="M10 6C14 24 24 30 32 32C42 30 50 24 54 6" /><P fill="#ffca1c" d="M20 38L46 32L48 40L38 43C38 52 32 56 26 54C20 52 18 44 20 38Z" /><circle cx="28" cy="46" r="3" fill={ink} /></>,
  chaine: <><path d="M9 10C12 34 22 44 32 46C42 44 52 34 55 10" fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" /><path d="M9 10C12 34 22 44 32 46C42 44 52 34 55 10" fill="none" stroke="#ffca1c" strokeWidth="3.600" strokeDasharray="4 2" /><circle {...line} cx="32" cy="50" r="7" fill="#ffca1c" /></>,
  cordon: <><path d="M8 22C4 52 60 52 56 22" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round" /><path d="M8 22C4 52 60 52 56 22" fill="none" stroke="#7fb2ea" strokeWidth="2.600" strokeDasharray="4 3" /><circle {...line} cx="21" cy="20" r="9" fill="#fff" /><circle {...line} cx="43" cy="20" r="9" fill="#fff" /><P {...thin} d="M30 19L34 19" /></>,
  cochonnet: <>{chainTo(26)}<circle {...line} cx="32" cy="45" r="13" fill="#e2a55c" /><P {...thin} d="M19.500 43C27 48 37 48 44.500 43" /></>,
  cigale: <>{chainTo(26)}<P fill="#ffe08a" d="M27 36L14 56L25 58L32 44L39 58L50 56L37 36Z" /><P fill="#ffca1c" d="M26 31L38 31L37 45L32 57L27 45Z" /><circle cx="26" cy="31" r="2.600" fill={ink} /><circle cx="38" cy="31" r="2.600" fill={ink} /></>,
  medaille: <><P fill="#25304f" d="M14 5L26 5L38 34L30 36Z" /><P fill="#d2222c" d="M50 5L38 5L26 34L34 36Z" /><circle {...line} cx="32" cy="45" r="13" fill="#ffca1c" /><text x="32" y="50.500" textAnchor="middle" fontSize="14" fontFamily="var(--display)" fill={ink}>0</text></>,
};
const strap = (c, more) => <><P fill={c} d="M25 4L39 4L41 60L23 60Z" />{more}</>;
const wrist = {
  bracelet: <><path d="M10 34C10 22 54 22 54 34C54 46 10 46 10 34Z" fill="none" stroke={ink} strokeWidth="11" /><path d="M10 34C10 22 54 22 54 34C54 46 10 46 10 34Z" fill="none" stroke="#e9c93a" strokeWidth="7" /><path d="M10 34C10 22 54 22 54 34C54 46 10 46 10 34Z" fill="none" stroke="#5db58d" strokeWidth="7" strokeDasharray="6 6" /></>,
  eponge: <><P fill="#fff" d="M14 18C24 23 40 23 50 18L50 46C40 51 24 51 14 46Z" /><path d="M14.500 28C24 33 40 33 49.500 28L49.500 36C40 41 24 41 14.500 36Z" fill="#d2222c" /></>,
  festival: <>{[["#e0318c", 14], ["#12a5b8", 28], ["#f2b632", 42]].map(([c, y]) => <g key={y}><P fill={c} d={`M8 ${y}C22 ${y + 6} 42 ${y + 6} 56 ${y}L56 ${y + 9}C42 ${y + 15} 22 ${y + 15} 8 ${y + 9}Z`} /><path d={`M20 ${y + 8}L26 ${y + 9}M38 ${y + 9}L44 ${y + 8}`} stroke="#fff" strokeWidth="3.500" /></g>)}</>,
  digitale: strap("#2b323c", <><P fill="#2b323c" d="M18 15L46 15L51 21L51 43L46 49L18 49L13 43L13 21Z" /><rect {...line} strokeWidth="1.800" x="19" y="23" width="26" height="18" fill="#c3cfac" /><text x="32" y="36.500" textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="monospace" fill={ink}>13:12</text></>),
  cuir: strap("#8b5a35", <><circle {...line} cx="32" cy="32" r="15" fill="#ffca1c" /><circle cx="32" cy="32" r="10.500" fill="#fff6dd" /><P {...thin} strokeWidth="2.400" d="M32 25L32 32L37 35" /></>),
  gourmette: <><path d="M7 32C7 20 57 20 57 32" fill="none" stroke={ink} strokeWidth="10" /><path d="M7 32C7 20 57 20 57 32" fill="none" stroke="#c3c8ce" strokeWidth="5.500" strokeDasharray="5 3" /><P fill="#dfe3e8" d="M14 34C24 40 40 40 50 34L50 45C40 51 24 51 14 45Z" /><P {...thin} strokeWidth="1.800" d="M22 42C28 44 36 44 42 42" /></>,
  montre: strap("#c3c8ce", <><P {...thin} d="M24 12L40 12M24 52L40 52" /><circle {...line} cx="32" cy="32" r="15" fill="#dfe3e8" /><circle cx="32" cy="32" r="10.500" fill="#25304f" /><P {...thin} stroke="#fff" strokeWidth="2.400" d="M32 25L32 32L37 35" /></>),
  or: strap("#e8b30f", <><P {...thin} d="M24 12L40 12M24 52L40 52" /><circle {...line} cx="32" cy="32" r="15" fill="#ffca1c" /><circle cx="32" cy="32" r="10" fill="#fff6dd" /><P {...thin} strokeWidth="2.400" d="M32 25L32 32L37 35" /></>),
};
const lobe = (skin, art) => <><P fill={skin} d="M22 8C40 0 54 12 48 28C45 36 42 38 40 46C38 54 26 54 25 45L22 34Z" /><P {...thin} d="M28 16C38 10 46 18 40 27C36 32 34 32 33 38" />{art}</>,
  ears = {
    puce: <><circle {...line} strokeWidth="1.800" cx="32" cy="46" r="5" fill="#ffca1c" /><circle cx="32" cy="46" r="2.600" fill="#eaf6ff" /></>,
    anneau: <><circle cx="32" cy="52" r="8" fill="none" stroke={ink} strokeWidth="6" /><circle cx="32" cy="52" r="8" fill="none" stroke="#ffca1c" strokeWidth="2.800" /></>,
  },
  finger = (skin, art) => <><P fill={skin} d="M22 60L22 14Q22 5 32 5T42 14L42 60Z" /><P {...thin} strokeWidth="1.800" d="M27 12Q32 8 37 12M28 25L36 25" />{art}</>,
  rings = {
    alliance: <P fill="#ffca1c" d="M20 39C27 43 37 43 44 39L44 45C37 49 27 49 20 45Z" />,
    chevaliere: <><P fill="#ffca1c" d="M20 40C27 44 37 44 44 40L44 46C37 50 27 50 20 46Z" /><ellipse {...line} cx="32" cy="43" rx="9" ry="7.500" fill="#ffca1c" /><ellipse cx="32" cy="43" rx="5.500" ry="4.200" fill="#27324a" /></>,
  };
const strip = <P fill="#6d4a2d" d="M4 12L60 12L60 21L4 21Z" />;
const belt = {
  chiffon: <>{strip}<P fill="#f3efe2" d="M22 17L42 17L46 54L38 50L32 57L26 50L18 54Z" /><P {...thin} stroke="#d2222c" d="M20.500 43L43.500 43M21 38L43 38" /></>,
  banane: <><P fill="#26262a" d="M3 20L61 20L61 27L3 27Z" /><P fill="#8a6fc0" d="M12 20C22 16 42 16 52 20C56 34 50 46 32 47C14 46 8 34 12 20Z" /><path d="M15 29L49 29L47 34" fill="none" stroke="#f2b632" strokeWidth="2.800" strokeLinecap="round" /></>,
  metre: <>{strip}<P fill="#ffca1c" d="M17 24L43 24C48 24 48 29 48 33L48 54L17 54Z" /><circle {...line} cx="31" cy="39" r="8" fill="#fff" /><P fill="#fff" d="M48 48L60 48L60 54L48 54Z" /></>,
  aimant: <>{strip}<P {...thin} strokeWidth="2.600" d="M32 21L32 42" /><P fill="#d2222c" d="M26 38L38 38L38 44L26 44Z" /><circle {...line} cx="32" cy="53" r="9" fill="#aeb6bf" /><P {...thin} d="M25 50C29 52 35 52 39 50" /></>,
  sacoche: <>{<P fill="none" stroke={ink} strokeWidth="2.600" d="M14 28C18 -2 46 -2 50 28" />}<P fill="#a5672f" d="M10 24L54 24L54 56L10 56Z" /><P fill="#8b5225" d="M10 24L54 24L54 34C48 44 16 44 10 34Z" /><P fill="#ffca1c" d="M28 37L36 37L36 45L28 45Z" /></>,
};
const bans = <><circle cx="32" cy="32" r="19" fill="none" stroke={ink} strokeWidth="3.500" opacity=".45" /><path d="M19 45L45 19" stroke={ink} strokeWidth="3.500" opacity=".45" /></>;

// ---- The whole body, as a plain figure. `arms`: a path for both.
const widths = { sec: 0.74, mince: 0.87, moyen: 1, costaud: 1.22, gourmand: 1.2 };
export function Figure({ look, pose = "M22 25L16 42M42 25L48 42", fill = "#8fb7d6", lean = 0 }) {
  const w = widths[look.carrure],
    h = { petit: 0.82, moyen: 0.92, grand: 1.04 }[look.taille],
    woman = look.base === "femme",
    belly = look.carrure === "gourmand",
    body = belly
      ? "M22 21C27 18 37 18 42 21C49 30 47 41 42 43L22 43C17 41 15 30 22 21Z"
      : woman
        ? "M23 21C28 19 36 19 41 21C41 27 38 29 38 32C38 36 42 38 42 43L22 43C22 38 26 36 26 32C26 29 23 27 23 21Z"
        : "M20 21C27 18.500 37 18.500 44 21L40.500 43L23.500 43Z";
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g transform={`translate(32 62) rotate(${lean}) scale(${w * h} ${h}) translate(-32 -62)`}>
        <path d="M27.500 42L26.500 60M36.500 42L37.500 60" stroke={ink} strokeWidth="10" strokeLinecap="round" />
        <path d={pose} stroke={ink} strokeWidth="8.500" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <P fill={fill} d={body} />
        <path d="M27.500 42L26.500 60M36.500 42L37.500 60" stroke={fill} strokeWidth="6" strokeLinecap="round" />
        <path d={pose} stroke={fill} strokeWidth="4.800" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {woman && <P fill={fill} d="M24 11C22 20 25 21 27 20L37 20C39 21 42 20 40 11C39 0 25 0 24 11Z" />}
        <ellipse {...line} fill={fill} cx="32" cy="11" rx={7 / Math.max(0.85, Math.min(1.1, w))} ry="7.800" />
      </g>
    </svg>
  );
}
const feasts = {
  poings: { pose: "M22 24L13 15L16 4M42 24L51 15L48 4" },
  baiser: { pose: "M22 25L15 40M42 25L50 21L40 14" },
  danse: { pose: "M22 24L12 28L8 18M42 24L52 20L56 30", lean: 9 },
  glissade: { pose: "M22 24L10 12M42 24L54 12", lean: -14 },
  trompette: { pose: "M22 25L15 40M42 25L49 20L41 14" },
};
// Lying on his back, a knee up.
const asleep = (
  <>
    <path d="M42 48L52 34L58 50" stroke={ink} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <P fill="#ffca1c" d="M21 41L43 42L44 52L21 53Z" />
    <path d="M42 48L52 34L58 50" stroke="#ffca1c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    <circle {...line} cx="13" cy="46" r="7.500" fill="#ffca1c" />
    <P {...thin} strokeWidth="2.600" d="M14 28L21 28L14 35L21 35M25 15L34 15L25 25L34 25" />
  </>
);
const moods = {
  souriant: <P fill="#fff" d="M22 40C28 43 36 43 42 40C41 50 23 50 22 40Z" />,
  concentre: <><P {...thin} strokeWidth="2.600" d="M27 45L37 45" /><P {...thin} strokeWidth="2.800" d="M18 25L28 28M46 25L36 28" /></>,
  ronchon: <><P {...thin} strokeWidth="2.600" d="M24 47C29 42 35 42 40 47" /><P {...thin} strokeWidth="2.800" d="M18 23L28 28M46 23L36 28" /></>,
  malin: <><P {...thin} strokeWidth="2.600" d="M25 44C31 48 37 46 41 40" /><P {...thin} strokeWidth="2.800" d="M18 27L28 27M46 22C42 20 38 21 36 24" /></>,
  doute: <><P {...thin} strokeWidth="2.600" d="M25 46C29 43 34 43 39 45.500" /><P {...thin} strokeWidth="2.800" d="M18 21C21 18 25 18 28 21M46 27L36 27" /></>,
};
const ages = { jeune: "25", adulte: "45", ancien: "70" };
// Where to look for what a choice changes on the head.
const zooms = { yeux: "14 14 36 36", sourcils: "14 10 36 36", nez: "17 22 30 30", bouche: "18 30 28 28", signe: "12 17 40 40" },
  whole = { tete: "9 5 46 54", menton: "14 28 36 36", oreilles: "7 5 50 54" };
const box = (art) => <svg viewBox="0 0 64 64" aria-hidden="true">{art}</svg>;

// How someone stands, seen from the side, or from the front for the hip. `nose`: where it points, in degrees.
const stances = {
  naturel: { trunk: "M31 26L31 38", arm: "M31 25L34 42", legs: "M31 43L32 60", head: [34, 11], nose: 5 },
  droit: { trunk: "M31 25C35 29 34 34 30 38", arm: "M27 25L22 41", legs: "M31 43L31 60", head: [31, 11.5], nose: 0 },
  voute: { trunk: "M36 26C30 25 27 31 28 38", arm: "M37 27L40 44", legs: "M29 43L32 60", head: [45, 16], nose: 32 },
  dehanche: { trunk: "M30 25L35 37", arm: "M39 25L47 33L40 39", legs: "M38 42L35 60M31 43L24 60", head: [29, 11] },
  menton: { trunk: "M31 26L31 38", arm: "M30 25L29 42", legs: "M31 43L31 60", head: [32, 11], nose: -38 },
};
// The drawing of the option `id` of a group, on someone who already has `look`. `team`: the colour of the top.
export function OptionIcon({ group, id, look, team }) {
  const mine = { ...look, [group]: id },
    tint = groups[group].tint,
    c = tint && colour(look, tint);
  if (["carrure", "taille", "base"].includes(group)) return <Figure look={mine} />;
  if (group === "posture") {
    const { trunk, arm: along, legs, head: [x, y], nose } = stances[id];
    return box(<><path d={legs} fill="none" stroke={ink} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" /><path d={trunk} fill="none" stroke={ink} strokeWidth="17" strokeLinecap="round" /><path d={trunk} fill="none" stroke="#8fb7d6" strokeWidth="12.500" strokeLinecap="round" /><P fill="none" strokeWidth="4" d={along} />{nose === undefined ? <><circle {...line} cx={x} cy={y} r="8.500" fill={colour(look, "peau")} /><path d={`M${x - 8} ${y - 1}A8.500 8.500 0 0 1 ${x + 8} ${y - 1}Q${x} ${y - 6} ${x - 8} ${y - 1}Z`} fill={colour(look, "cheveux")} stroke={ink} strokeWidth="2" strokeLinejoin="round" /><circle cx={x - 2.8} cy={y + 1.5} r="1.300" fill={ink} /><circle cx={x + 2.8} cy={y + 1.5} r="1.300" fill={ink} /></> : <g transform={`rotate(${nose} ${x} ${y})`}><circle {...line} cx={x + 8} cy={y + 2} r="2.200" fill={colour(look, "peau")} /><circle {...line} cx={x} cy={y} r="8.500" fill={colour(look, "peau")} /><circle cx={x + 7} cy={y + 2} r="2" fill={colour(look, "peau")} /><path d={`M${x + 6} ${y - 6}A8.500 8.500 0 1 0 ${x - 5} ${y + 6.5}C${x - 1} ${y + 2} ${x - 3} ${y - 3} ${x + 6} ${y - 6}Z`} fill={colour(look, "cheveux")} stroke={ink} strokeWidth="2" strokeLinejoin="round" /><circle cx={x + 3.5} cy={y - 0.5} r="1.500" fill={ink} /></g>}</>);
  }
  if (group === "victoire")
    return id === "sieste" ? box(asleep) : <Figure look={plainFigure} fill="#ffca1c" {...feasts[id]} />;
  if (group === "age") return <span className="persoage">{ages[id]}<i>ans</i></span>;
  if (group === "humeur")
    return box(<><circle {...line} cx="32" cy="33" r="26" fill="#ffca1c" /><circle cx="23.500" cy="32" r="3" fill={ink} /><circle cx="40.500" cy="32" r="3" fill={ink} />{moods[id]}</>);
  if (group === "ecusson") return id === "aucun" ? box(<><P fill={team} d={shirt} /><circle {...line} cx="42" cy="31" r="4.500" fill="#f3eee0" /></>) : box(<g transform="translate(32 32) scale(0.6)">{id === "federation" ? <><path d="M0 -49L44 -30V24L0 49L-44 24V-30Z" fill="#ffd16c" /><path d="M0 -44L39 -27V21L0 44L-39 21V-27Z" fill="#0b2345" /><path d="M-8 9Q-25 -3 -34 11Q-29 -10 -13 -3Q-25 -16 -36 -7Q-27 -27 -9 -11Q-18 -25 -28 -21Q-12 -36 -3 -9L3 6Z" fill="#438fff" /><path d="M-20 -9Q-2 3 5 -19Q7 -30 21 -24L26 -17L19 -15Q21 15 3 13Q-11 12 -20 -9" fill="#fff9e9" /><path d="M5 -23Q1 -31 8 -30Q11 -40 16 -31Q25 -36 21 -25Q13 -29 5 -23M19 -14Q31 -14 24 -6Q20 -5 19 -14" fill="#eb3443" /></> : crests[id].map(([d, fill, stroke, w], i) => <path key={i} d={d} fill={fill ?? "none"} stroke={stroke ?? "none"} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />)}</g>);
  if (id === groups[group].none && group !== "barbe" && group !== "signe") return box(bans);
  if (["nomdos", "numero", "role"].includes(group)) {
    const words = group === "numero" ? numberOf(id) : group === "nomdos" ? "TOI" : { pointeur: "POINT", milieu: "MILIEU", tireur: "TIR" }[id];
    return box(<><P fill={team} d={shirt} /><text x="32" y={group === "numero" ? 42 : 38} textAnchor="middle" fill="#f3eee0" fontFamily="'Lilita One', sans-serif" fontSize={group === "numero" ? [0, 25, 21, 15][words.length] : [0, 0, 0, 14, 0, 10, 8.5][words.length]}>{words}</text></>);
  }
  if (Object.hasOwn(placements,group)) {
    const {paper,src}=partners[id];
    return box(<><rect x="0" y="14" width="64" height="36" rx="5" fill={paper}/><image x="2" y="16" width="60" height="32" href={src}/></>);
  }
  if (group === "bronzage" && id !== "lunettes") return box(<>{arm(colour(look, "peau"), id === "boulodrome" ? "#c0562f" : "#b9713f", team)}{id === "boulodrome" && <circle cx="51" cy="13" r="6" fill="#ffca1c" stroke={ink} strokeWidth="2" />}</>);
  if (group === "tatouage") return box(<><circle {...line} cx="32" cy="32" r="27" fill={colour(look, "peau")} /><g fill="none" stroke={["p7", "p8", "p9"].includes(look.peau) ? "#1c120e" : "#33454f"} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{inks[id]}</g></>);
  if (group === "porthaut") {
    const [has, up] = [(way) => waysOf(look.haut).includes(way), (...ways) => ways.includes(id) || id === "total"],
      raised = up("manches", "rentremanches", "colmanches"),
      cut = raised ? rolled : has("manches") ? sleeves : shirt;
    return box(<><P fill={team} d={cut} />{raised && <P fill="#f3eee0" d="M6.500 33L16 35L15 41L5.500 39ZM57.500 33L48 35L49 41L58.500 39Z" />}{up("rentre", "rentrecol", "rentremanches") && <P fill="#d8c08c" d="M15 43L49 43L51 62L34 62L32 53L30 62L13 62Z" />}{has("col") && <P fill="#f3eee0" d={up("col", "rentrecol", "colmanches") ? "M22 13L18 2L29 7L32 19L35 7L46 2L42 13L32 23Z" : "M22 10L32 20L42 10L38 7L26 7Z"} />}</>);
  }
  if (group === "port") {
    const [c, peak] = [colour(look, "chapeaucol"), <P key="v" fill={colour(look, "chapeaucol")} d="M14 40C22 32 42 32 50 40C54 45 52 50 47 48C38 43 26 43 17 48C12 50 10 45 14 40Z" />];
    return box(<><P fill={c} d="M12 40C12 20 21 12 32 12C43 12 52 20 52 40C41 34 23 34 12 40Z" /><P {...thin} d="M32 12L32 35" />{id === "droit" ? peak : id === "travers" ? <P fill={c} d="M10 40C16 33 30 32 38 35C30 40 20 47 9 50C4 50 5 44 10 40Z" /> : <P fill="none" strokeWidth="2.600" d="M23 36C25 28 39 28 41 36" />}</>);
  }
  if (group === "signe" && id === "doigt") return box(<><P fill={colour(look, "peau")} d="M23 58L23 14Q23 7 32 7T41 14L41 58Z" /><P {...thin} strokeWidth="1.800" d="M27 13Q32 9 37 13M28 47L36 47" /><rect {...line} x="19" y="24" width="26" height="14" rx="4" fill="#d99a62" /><rect x="27" y="26.500" width="10" height="9" fill="#fbefdc" /></>);
  const flat = { haut: tops, bas: bottoms, pieds: shoes, chaussettes: socks }[group]?.[id];
  if (flat) return box(flat(group === "haut" ? team : ownColours(group, id) ? undefined : c));
  const thing = { cou: neck, poignet: wrist, ceinture: belt }[group]?.[id];
  if (thing) return box(thing);
  if (group === "boucle") return box(lobe(colour(look, "peau"), ears[id]));
  if (group === "bague") return box(finger(colour(look, "peau"), rings[id]));
  return <Head look={group === "bronzage" ? { ...mine, bronzed: true } : mine} bare={!["chapeau", "lunettes"].includes(group)} box={zooms[group] ?? whole[group]} near={!!zooms[group]} />;
}
// A bare arm out of a sleeve, pale, then tanned.
const arm = (skin, tan, top) => <><P fill={skin} d="M20 20L40 20L41 60L21 60Z" /><path fill={tan} d="M20.500 37L40.500 37L41 60L21 60Z" /><P {...thin} d="M20 20L21 60M40 20L41 60" /><P fill={top} d="M14 6L46 6L45 27L16 27Z" /></>,
  inks = {
    ancre: <><circle cx="32" cy="16" r="4" /><path d="M32 20L32 48M24 26L40 26M17 36C18 45 25 48 32 48C39 48 46 45 47 36" /></>,
    cigale: <><path d="M26 17L38 17L38 25L32 47L26 25ZM26 24L17 45L24 50L30 36M38 24L47 45L40 50L34 36" /></>,
    soleil: <><circle cx="32" cy="32" r="8" />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M32 18L32 12" transform={`rotate(${45 * i} 32 32)`} />)}</>,
    boules: <><circle cx="24" cy="36" r="10" /><circle cx="40" cy="36" r="10" /><circle cx="32" cy="18" r="3.500" /></>,
  };
// A model painted in its own colours keeps them whatever the player picked.
const ownColours = (group, id) => { const model = { pieds: shoeModels, chaussettes: sockModels }[group]?.[id]; return !!model && !tinted(model); };
const plainFigure = { base: "homme", carrure: "moyen", taille: "petit" };
