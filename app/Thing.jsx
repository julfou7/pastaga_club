"use client";
// The picture of anything that can be won, from either list: boules, ring, jack, bag (lib/skins.mjs), or a piece of the
// character (lib/perso.mjs). `shade`: only its outline, for what is still to win.
import { groups, usual } from "../lib/perso.mjs";
import { OptionIcon } from "./PersoIcons";
import { bare, engravedWith, Small } from "./Skins";

export const Thing = ({ item, name = "Marcel", shade }) => (
  <span className={`thing ${item.slot}${shade ? " shade" : ""}`} aria-hidden="true">
    {Object.hasOwn(groups, item.slot) ? (
      <OptionIcon group={item.slot} id={item.id.split(":")[1]} look={usual} team="#8794a8" />
    ) : (
      <Small item={item} look={engravedWith(item, { ...bare, boules: "inox" })} name={name} />
    )}
  </span>
);
