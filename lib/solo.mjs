// A mène laid out in advance and played alone: the daily challenge, one of « Les 100 défis », or the training. It is not a game: no
// figures, no Fanny, no score to announce, and nobody gives a clue.
export const isLaidOut = (g) => Boolean(g.defi || g.cent || g.drill);
