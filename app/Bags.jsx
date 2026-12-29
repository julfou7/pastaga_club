// The picture of a bag, taken from its model: node scripts/sacs.mjs.
export const Bag = ({ id }) => (
  <span className="bag">
    <img src={`/sacs/${id}.webp`} width="520" height="260" alt="" />
  </span>
);
