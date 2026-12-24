// Reactions sent during an online game. The network only carries the name of a reaction, so its
// emoji can later become a drawing without changing the server or the games already open.
export const reactions = {
  rire: { emoji: "😂", name: "Mort de rire" },
  pouce: { emoji: "👍", name: "Bien joué" },
  bravo: { emoji: "👏", name: "Bravo" },
  aie: { emoji: "😱", name: "Aïe" },
  doigt: { emoji: "🖕", name: "Doigt d’honneur" },
  // A stroke of luck. The cat alone would not be understood, so the words show too.
  chatte: { emoji: "🐱", name: "La chatte !", said: true },
  sante: { emoji: "🍻", name: "Santé" },
  sieste: { emoji: "😴", name: "Tu dors ?" },
};
export const isReaction = (id) => typeof id === "string" && Object.hasOwn(reactions, id);
// How long a reaction shows in large, and how many the panel of a computer remembers.
export const shownFor = 3000;
export const kept = 4;
// One reaction per player in this time. The server allows for a message that travels faster.
export const pause = 3000;
export const tolerance = 500;
