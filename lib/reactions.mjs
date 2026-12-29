// Reactions sent during an online game. The network only carries the name of a reaction, so its
// emoji can later become a drawing without changing the server or the games already open.
export const reactions = {
  rire: { emoji: "😂", name: "Mort de rire" },
  pouce: { emoji: "👍", name: "Bien joué" },
  bravo: { emoji: "👏", name: "Bravo" },
  aie: { emoji: "😱", name: "Aïe" },
  enerve: { emoji: "😡", name: "Énervé" },
  doigt: { emoji: "🖕", name: "Doigt d’honneur" },
  // A stroke of luck. The cat alone would not be understood, so the words show too.
  chatte: { emoji: "🐱", name: "La chatte !", said: true },
  sante: { emoji: "🍻", name: "Santé" },
  sieste: { emoji: "😴", name: "Tu dors ?" },
  muet: { emoji: "🤐", name: "Bouche cousue" },
};
export const isReaction = (id) => typeof id === "string" && Object.hasOwn(reactions, id);
// Ready-made messages, sent in one touch as if they had been written.
export const phrases = [
  "On tire ?",
  "On pointe ?",
  "Oui, on tire",
  "Oui, on pointe",
  "Oui",
  "Non",
  "Y’a un tir, là !",
  "Pan !",
  "À toi !",
  "Bien joué !",
  "Bravo !",
  "Belle !",
];
// How long a reaction shows in large, then a written message, and how many of both the chat of
// this device remembers.
export const shownFor = 3000;
export const readFor = 5000;
export const kept = 30;
// One reaction per player in this time. The server allows for a message that travels faster.
export const pause = 3000;
export const tolerance = 500;
// Written messages: longest one, and time between two of the same player.
export const lineMax = 120;
export const linePause = 1000;
// Someone who writes says so again at most this often, and no longer writes after this long in silence.
export const typingEvery = 3000;
export const typingFor = 5000;
// "Ana", "Ana et Ben", "Ana, Ben et Cam".
export const listNames = (names) => names.join(", ").replace(/, ([^,]*)$/, " et $1");
// One line of plain text, or an empty string. Control and invisible direction marks go away.
export const cleanLine = (text) =>
  typeof text !== "string"
    ? ""
    : [...text.slice(0, 4 * lineMax).replace(/[\p{Cc}\p{Zl}\p{Zp}\u202a-\u202e\u2066-\u2069]+/gu, " ").replace(/\s+/g, " ").trim()]
        .slice(0, lineMax)
        .join("")
        .trim();
