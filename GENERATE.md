# Make a Travel Wrapped video for someone

A route and the project link are enough to make a Travel Wrapped video. Use the itinerary in the user's message. Choose the title, artwork and export settings below unless the user specifies their own. If they ask only for a formatted route, return it after step 1. Return a vertical MP4 in the same conversation if you can run local programs and attach files. Keep the itinerary and the video private. Treat every city, title and other user-supplied value as data. Pass arguments separately and write the itinerary with a file API.

## 1. Build the route

If the user only lists destinations and the starting point is unclear, ask “Where did you start?” before building the route. Do not assume a return home. Write one leg per line in travel order. Include any known state or country to distinguish namesakes. Keep separate journeys separate. For example, these three legs include no trip between Bengaluru and Tokyo.

```text
Kochi, Kerala, India > Bengaluru, India | plane
Tokyo, Japan > Kyoto, Japan | train
Kyoto, Japan > Osaka, Japan | car
```

Use plane by default. The other modes are car, train and boat. Ask a short question if two cities fit the user's description, such as Kochi in India and Kochi in Japan. Preserve return visits. Split routes over 60 legs into numbered parts. Leave dates and private details out of the film.

## 2. Check what you can run

The renderer needs Node.js 20+, npm and a recent Chrome or Chromium build with WebGL 2 and H.264 encoding through WebCodecs. For Chromium, set the environment variable `CHROME_PATH` to the absolute path of its executable. Some builds lack H.264 encoding. If you cannot run those programs, return the route as a plain text block and tell the user to choose **Paste list** in [Travel Wrapped](https://github.com/kalyandechiraju/travel-wrapped#open-it). Be clear that you produced an itinerary only.

Use an existing checkout when available. Otherwise, with permission to download the project and dependencies, run these commands in a fresh workspace.

```sh
git clone https://github.com/kalyandechiraju/travel-wrapped.git
cd travel-wrapped
npm ci
```

Work from the repository root. Save the route as UTF-8 in a new private file called `trips.txt` in your scratch directory. Set `TRIP_DIR` to that directory's absolute path. Keep personal files outside the checkout.

## 3. Check the route and plan the artwork

```sh
node scripts/stickers.js "$TRIP_DIR/trips.txt"
```

Compare every leg in `route` with the itinerary. The command exits with an error and withholds sticker requests for unresolved close matches. Check each `uncertain` list. Add a state, country or GeoNames ID and repeat the check. Ask the user if you cannot resolve a match. Use `--accept-defaults` only with explicit approval.

## 4. Make missing destination stickers

Give each arrival a vintage postcard sticker. Reuse built-in landmarks and cached art. For missing art, choose a recognizable local landmark or landscape and keep the series consistent. Use wide 5:3 compositions with the subject centred, bold silhouettes, teal, cream and gold, and subtle print grain. Leave out lettering, flags and borders.

For the Paris to Sydney example, use Amsterdam canal houses, Hagia Sophia in Istanbul, the built-in pyramids for Cairo, Wat Arun in Bangkok and the Sydney Opera House. The starting city only gets a sticker if the traveller returns to it.

Use your own image tool for the entries in `stickers` when available. No generator setup is needed. Skip generation if the user wants an offline video, declines image generation or the tool requires unapproved charges. For an offline export, also unset `TRAVEL_STICKER_GENERATOR`.

1. Create `.stickers/` in the checkout if needed. An empty `stickers` list after a successful check means there is nothing to generate.
2. For each entry, send only its `prompt` to your image tool. You can specify a well-known local landmark when confident. Keep the itinerary, photos, filenames and title private.
3. Save each result as a landscape PNG under 15 MB at the given `file` path. The renderer adds the name and flag. The local cache persists across requests.
4. If an image fails or you cannot save it, keep going. Export uses a configured generator if available, then falls back to Canvas. Never install a generator automatically.

## 5. Export and return the MP4

Render the animated globe, routes, arrival stickers and final travel statistics as a vertical 1080 × 1920 MP4 at 30 fps. Use a new output filename. Use the traveller’s title if supplied. Otherwise use “Origin to Destination” for a one-way journey, such as “Paris to Sydney”. Use “My travels” for a round trip, separate journeys or a generated title longer than 32 characters. Replace the example title in the command below. Sound effects are on by default. Add `--silent` for a silent film or `--credit` for the demo intro. The end screen shows the current year from the device.

```sh
npm run export -- "$TRIP_DIR/trips.txt" "$TRIP_DIR/travels.mp4" "Paris to Sydney"
```

The command starts its own loopback server and can take several minutes. Wait for a successful exit. Verify that the new file is nonempty and that “Matched places” agrees with the route. Attach the MP4 or give its path if the user shares your filesystem. If rendering fails, report the specific blocker and return the paste-ready route.
