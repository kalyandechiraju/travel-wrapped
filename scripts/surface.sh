#!/bin/sh
# July Blue Marble reflectance without artificial hill shading. Lift the
# darker midtones before JPEG compression to keep variations in forest cover.
set -eu
folder=${1:?Pass a directory containing the NASA base layer as base.jpg}
ffmpeg -v error -threads 1 -i "$folder/base.jpg" -filter_threads 1 \
  -vf "scale=16128:8064:flags=lanczos,format=gray,lut=y='255*sqrt(val/255)'" \
  -pix_fmt gray -f rawvideo -threads 1 -y "$folder/cover.raw"
node scripts/tiles.js "$folder" cover
for n in 0 1 2 3; do
  ffmpeg -v error -threads 1 -f rawvideo -pix_fmt gray -s 8192x4096 -i "$folder/cover$n.raw" -frames:v 1 -threads 1 -q:v 3 -y "public/assets/cover$n.jpg"
done
