#!/bin/sh
# Run from the repo root with unpacked Natural Earth data in a scratch folder.
set -eu
folder=${1:?Pass a directory containing the unzipped data}
ffmpeg -v error -threads 1 -i "$folder/GRAY_HR_SR_OB.tif" -filter_threads 1 \
  -vf "scale=16128:8064:flags=lanczos" -pix_fmt gray -f rawvideo -threads 1 -y "$folder/relief.raw"
node scripts/shore.js "$folder"
node scripts/tiles.js "$folder" shore relief
for n in 0 1 2 3; do
  ffmpeg -v error -threads 1 -f rawvideo -pix_fmt gray -s 8192x4096 -i "$folder/shore$n.raw" -frames:v 1 -threads 1 -compression_level 9 -y "public/assets/shore$n.png"
  ffmpeg -v error -threads 1 -f rawvideo -pix_fmt gray -s 8192x4096 -i "$folder/relief$n.raw" -frames:v 1 -threads 1 -q:v 3 -y "public/assets/relief$n.jpg"
done
