import { skin } from "./boules.js";
import { packed } from "./gravure.js";

// Draws a boule of the workshop away from the page: about a second of work, during which nothing else could move.
// In: { id, look, width }, where `look` has a `work`. Out: { id, maps }, for `unpacked` in lib/gravure.js.
self.onmessage = ({ data: { id, look, width } }) => {
  const maps = packed(skin(look, width));
  self.postMessage({ id, maps }, maps.flat().map((one) => one.data.buffer));
};
