#!/bin/sh
# Copy a finished bake into the website, all of it or none of it.
set -e
cd "$(dirname "$0")"
S=runtime/stage; W=../..
for f in houseLight.json models/home.glb models/home-leaves.glb light/sky.webp light/living.webp light/outside.webp; do
  test -s "$S/$f" || { echo "missing $S/$f, nothing published"; exit 1; }
done
cp "$S"/models/*.glb "$W/public/models/"
cp "$S"/light/*.webp "$W/public/light/"
cp runtime/door.glb "$W/public/models/home-door.glb"
cp "$S/houseLight.json" "$W/src/data/houseLight.json"
echo published
