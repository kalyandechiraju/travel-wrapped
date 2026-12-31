# <img src="public/mark.svg" width="36" height="36" alt=""> Travel Wrapped

Turn your trips into a vertical globe video with illustrated city stickers. The local renderer needs no account or API key.

## Try it with Grok or another AI agent

Share your route and the project link. Include how you travelled if you want specific transport modes.

```text
I took the train from Paris to Amsterdam, then flew to Istanbul, Cairo, Bangkok and Sydney.

Make my Travel Wrapped using https://github.com/kalyandechiraju/travel-wrapped
```

**For AI agents:** When someone shares an itinerary and this project link, follow the [video guide](GENERATE.md) to check the route, create vintage postcard stickers and return the finished MP4. Use the traveller’s own route.

An agent needs terminal access and compatible Chrome or Chromium to export the MP4. Image tools may send individual place names to their provider. Ask for offline rendering to skip generation. See the [agent guide](GENERATE.md) for details.

![Frames from the fictional Seoul to London example, including Tokyo, the longest flight, Paris and the final totals](docs/preview.jpg)

## More prompts

**Make a round-trip video**

```text
I flew from Bengaluru to Singapore, then to Tokyo and back to Bengaluru.
Make a vertical video called “My Asia Trip” and send me the MP4.
https://github.com/kalyandechiraju/travel-wrapped
```

**Combine two trips in a silent video**

```text
I took a train from Paris, France to London, UK.
On a separate trip, I drove from Boston, Massachusetts to Portland, Maine.
Make one silent MP4 called “Two Getaways”. Don’t connect London to Boston.
https://github.com/kalyandechiraju/travel-wrapped
```

**Turn travel notes into a list to paste**

```text
I flew from Kochi, India to Mumbai, then took a train to Pune.
Format this for Travel Wrapped’s Paste list using the guide below.
Return only the route, one leg per line, with the travel mode.
https://github.com/kalyandechiraju/travel-wrapped
```

## Open it

Use Node.js 20+ with npm and a recent Chrome or Chromium build with WebGL 2 and H.264 encoding through WebCodecs. Tested on Linux with Node 22 and Chrome 159.

1. In the cloned folder run `npm ci && npm start`. The first install downloads packages from npm. Later launches need only `npm start`.
2. Open [127.0.0.1:4173](http://127.0.0.1:4173) in Chrome. Choose **Start fresh**, type a city and pick a match with a click, a tap or the arrow keys and Enter. Repeat for each stop. Use **Paste list** for a longer itinerary. Check the matches and title, then choose **Export MP4**. Press Ctrl+C in the terminal to stop the server.

If the port is busy, run `PORT=4174 npm start` on Linux and use the printed address. Use the loopback server. Opening the HTML as a file will not work.

The globe opens in **Daylight**. Its bundled maps take 24.36 MB and combine satellite surface detail, shaded terrain and coastal shelves. **Night lights** loads a further 2.96 MB when selected. Choose **Night lights** or **Cut paper** for another look. Open **Check route & photos** and use **Add photo** to put a JPEG, PNG or WebP into a destination sticker. Photos are centre-cropped, limited to 15 MB each, reused across repeat visits and held only in this tab. The sample uses original illustrated landmarks for six cities. Other stops use [cached artwork](#destination-stickers) when available, then a balloon, folded glider or compass with their flag. Select a city to change it. Use the arrows to reorder stops and × to remove one. Each travel mode describes the trip to that stop. Editing stops preserves the film title and intro setting. Set your own title of up to 32 characters or leave it blank for “My travels”. The demo intro and sound each have their own switch. The end screen shows the current year from your device.

Use the play button or drag the timeline. Preview can skip frames on a slow computer. The exporter renders every frame in order at 1080 × 1920 and 30 fps, using limited-range H.264 in MP4 and optional 48 kHz AAC. It can take several minutes on software graphics. Leave the tab open. You can cancel, or save the completed file again.

## Destination stickers

Agents can create missing art with their own image tools. The [agent guide](GENERATE.md#4-make-missing-destination-stickers) covers the workflow. To see the prompts and output paths yourself, run `node scripts/stickers.js trips.txt`. The JSON contains the matched route and one sticker request per missing destination, even on repeat visits.

The editor and CLI use your photo first, then a built-in landmark, then a local `.stickers/<GeoNames ID>.png` file, then Canvas artwork. Use landscape PNGs under 15 MB. The centre crop is 800 × 480. Reload the route after adding files. The cache is ignored by Git and persists until you delete the files. Cached filenames can reveal destinations.

For automatic generation during CLI export, set `TRAVEL_STICKER_GENERATOR` to the absolute path of a trusted executable. It receives one city illustration prompt as its only argument and writes PNG, JPEG or WebP bytes to stdout. It has two minutes per missing city. Failed images fall back to Canvas. The editor never runs commands. No generator is bundled. External tools may send the city name and region to a provider and incur charges. Leave the variable unset for offline use.

## Text format

Use UTF-8. Each nonempty line describes one leg or a chain. The preferred form is `Origin > Destination | mode`. Omit the mode for a plane. The other choices are car, train and boat.

```text
Seoul > Tokyo
Tokyo > Singapore
Singapore > Dubai
Dubai > Cairo
Cairo > Paris, FR
Paris, FR > London, GB | train
```

You can also paste one city per line for a continuous route. Use an arrow or “to” for a single trip, or ↔ for a return. A chain like `Rome → Paris → London` becomes two trips. Independent rows stay separate. Lines starting with # are comments. Bullets, transport emoji, tabs and leading dates such as `2025-03-04`, `12/03/2025`, `4 March 2025` and `04.03.2025` are accepted. Dates are ignored. The tool does not read tickets, airport codes or arbitrary prose.

A CSV can have an optional transport column after the destination. A date can come first or last. Quote any field containing a comma. Keep each row on one line.

```csv
Date,From,To,Mode
2025-03-04,"Paris, France","London, UK",train
2025-03-10,"London, UK","San Francisco, CA",plane
```

Search is offline across 32,174 GeoNames places and filtered alternate names. Names ignore accents and case. The film keeps your spelling with tidied capitals. It omits country and state qualifiers from the place name. The route check shows which place and country supplied the coordinates.

To narrow a match, try `Paris (France)`, `Paris 🇫🇷`, `Paris, US-TX`, `Portland, Maine`, `Toronto, ON`, `Sydney, NSW`, `Manali, Himachal Pradesh` or `San Francisco, CA, USA`. US, Canadian and Australian subdivisions accept full names or postal codes. Indian states accept full names. Add the country after the state to resolve ambiguous codes. Use an arrow or quote CSV fields when a state or country name is itself a stop.

Check automatic choices before exporting. For pasted trips, **Check route & photos** lists alternatives. A close match opens the check and blocks export until you choose a place. Choose a place in the dropdown to lock its GeoNames ID, or type it directly, as in `Paris [4717560]`. For a close match such as `London > Springfield`, add the state, as in `London > Springfield, Illinois`.

The 665 curated names, national capitals and cities with at least 250,000 people keep their defaults. Two routes have specific local choices in either direction. Boston pairs with Portland, Maine, and Detroit pairs with Toledo, Ohio. Seattle still pairs with Portland, Oregon, and Madrid with Toledo, Spain. An explicit state or ID takes priority.

For smaller places, a direct namesake can compete if it has at least half the default's population. A neighbouring stop must be within 250 km of the winner and more than twice as far from the runner-up. If the evidence conflicts or gives no clear winner, the editor flags a close match. A single leg never switches both ends.

Some destinations use a representative point. Goa uses Panjim, Bali uses Denpasar, Santorini uses Firá and Cappadocia uses Göreme. Countries and islands can use a geographic centre. Many villages are absent. Unknown, malformed and coincident stops block export. Split lists longer than 60 trips. The encoded video is held in memory.

The labels show distances between matched coordinates on a sphere of radius 6,371.0088 km. Totals round once after summing. Countries count distinct GeoNames country or territory codes. Routes are illustrative great-circle paths, including cars, trains and boats. They can cross water or land. Trips under 200 km use a separate route card. The ending zooms to regional journeys and keeps the globe for wide trips. It labels visible stops where space permits, starting with the endpoints. Distant stops can be on the hidden side. Daylight keeps north close to the top of the frame. The night lighting, relief colours and fine texture are illustrative. The maps are historical composites, independent of the date of travel.

## Command for people and agents

After `npm ci`, save a text file in the format above and run this from the repository root. No separate running server is needed.

```sh
npm run export -- sample.txt output/sample.mp4 "East to West" --credit
```

For a quick test, save this single trip in `short.txt` and run the following command.

```text
Boston > Portland | train
```

```sh
npm run export -- short.txt output/short.mp4 "New England"
```

Use a new output path for each run. The title is optional. Use `--silent` for video only. Include `--credit` to show the demo intro. The command prints automatic choices and alternatives before rendering. A close match stops the export. Add a country, state or GeoNames ID to the input, or pass `--accept-defaults` to keep the displayed choices. All flags work with or without a title.

The command starts a temporary loopback server and drives the same page and export button in installed Chrome. Set `CHROME_PATH` to the executable path for Chromium or a nonstandard Chrome installation. Some Chromium builds lack H.264 encoding. To limit rendering to four CPUs on Linux, prepend `taskset -c 0-3` to the command. Set TMPDIR and npm_config_cache to an existing scratch directory if you want to control where temporary files go.

The local editor has no trip upload, tracking or user account. It requests only local assets, including flags and cached stickers. The server binds to 127.0.0.1, serves an allowlist of files and keeps no request log. Reloading clears the editor. See [credits and suggested attribution](CREDITS.md) before sharing a video.

## Development

- `npm test` runs the licence, lookup, parser, geometry, timing, colour and sound tests. The lookup tests cover [1,106 names](test/destinations.txt) and every directed pair of [183 major destinations](test/major-cities.txt).
- `python3 scripts/independent.py /path/to/cities15000.zip` independently checks the six example distances against the original GeoNames archive.
- `python3 scripts/check_video.py output/sample.mp4` checks the supplied sample with FFmpeg and ffprobe. It expects the original itinerary, frame count and sound.
- After exporting the sample, `node scripts/gallery.js` uses FFmpeg and Chrome to rebuild the 12-frame contact sheet and six JPEGs in `output/`, and replaces `docs/preview.jpg`. Its frame choices are specific to the bundled example.
- The product name is the single `productName` value in public/brand.js. The clip title is editable.
- public/story.js controls timing. public/crumple.js folds the paper mesh. public/film.js composes projected routes and souvenirs over public/earth.js. public/export.js writes explicit timestamps. The editor and CLI use the same pipeline.

Run `node scripts/startup.js` to test picking cities before the globe loads. To rerun the browser checks against the running server on Linux, use `TEST_PORT=4173 node scripts/smoke.js`. To include a silent test export with a sticker photo, pass two file paths after the script name, first a new MP4 destination and then a local JPEG path.

## Licence

The [MIT licence](LICENSE) covers this project’s own code and drawings. The maps, city data, fonts, flags and npm packages keep their own licences and credits. See [CREDITS.md](CREDITS.md) for sources, notices and attribution.
