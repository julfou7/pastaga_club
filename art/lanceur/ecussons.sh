#!/bin/sh
set -eu
mkdir -p public/ecussons
for id in $(node --input-type=module -e 'import {partners} from "./lib/sponsors.mjs";console.log(Object.keys(partners).join(" "))'); do
  src=$id
  if [ "$id" = ricarreau ]; then src=ricarreau-large; fi
  convert "docs/marques/$src.png" -resize '480x180>' -quality 93 "public/ecussons/$id.webp"
done
