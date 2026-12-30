# travel-wrapped

![Frames from the fictional Seoul to London example, including Tokyo, the longest flight, Paris and the final totals](docs/preview.jpg)

**Travel Wrapped** turns a list of trips into a vertical MP4 on your computer. No account, API key, paid service or remote map server. Use Node.js 20+ with npm and a recent desktop Google Chrome with WebGL 2 and H.264 WebCodecs. Tested on Linux with Node 22 and Chrome 159.

## Open it

1. In the cloned folder run `npm ci && npm start`. The first install downloads packages from npm. Later launches need only `npm start`.
2. Open [127.0.0.1:4173](http://127.0.0.1:4173) in Chrome. Paste trips, check the matches and title, then choose **Export MP4**. Press Ctrl+C in the terminal to stop the server.

If the port is busy, run `PORT=4174 npm start` on Linux and use the printed address. Use the loopback server. Opening the HTML as a file will not work.

The globe opens in **Daylight**. Its bundled maps take 24.36 MB and combine satellite surface detail, shaded terrain and coastal shelves. **Night lights** loads a further 2.96 MB when selected. Choose **Night lights** or **Cut paper** for another look. Open **Check route & photos** and use **Add photo** to put a JPEG, PNG or WebP into a destination sticker. Photos are centre-cropped, limited to 15 MB each, reused across repeat visits and held only in this tab. The sample uses original illustrated landmarks for six cities. Other stops get a balloon, folded glider or compass with their flag. Editing the example trips clears its default title and turns off **Intro & closing credit**. Set your own title of up to 32 characters or leave it blank for “My travels”. The credit and sound each have their own switch.

Use the play button or drag the timeline. Preview can skip frames on a slow computer. The exporter renders every frame in order at 1080 × 1920 and 30 fps, using limited-range H.264 in MP4 and optional 48 kHz AAC. It can take several minutes on software graphics. Leave the tab open. You can cancel, or save the completed file again.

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

Search is offline across 32,061 GeoNames places and filtered alternate names. Names ignore accents and case. The film keeps your spelling with tidied capitals. It omits country and state qualifiers from the place name. The route check shows which place and country supplied the coordinates.

To narrow a match, try `Paris (France)`, `Paris 🇫🇷`, `Paris, US-TX`, `Portland, Maine`, `Toronto, ON`, `Sydney, NSW`, `Manali, Himachal Pradesh` or `San Francisco, CA, USA`. US, Canadian and Australian subdivisions accept full names or postal codes. Indian states accept full names. Add the country after the state to resolve ambiguous codes. Use an arrow or quote CSV fields when a state or country name is itself a stop.

Check automatic choices before exporting. Curated defaults cover 426 travel names. Other searches start with exact names, then alternate names, favouring larger places. A direct namesake within 500 km of a neighbouring stop can win if it cuts the total distance to adjacent stops by more than 45%. This can guess wrong on long flights. Use the dropdown to lock in a specific GeoNames ID, such as `Paris [4717560]`. The command prints your input, automatic selections and alternatives before rendering.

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

Use a new output path for each run. The title is optional. Use `--silent` for video only. Include `--credit` to show the demo intro and credit. Both flags work with or without a title. The command starts a temporary loopback server and drives the same page and export button in installed Chrome. On Linux use `CHROME_PATH=/absolute/path/to/chrome` for a nonstandard binary. To limit rendering to four CPUs on Linux, prepend `taskset -c 0-3` to the command. Set TMPDIR and npm_config_cache to an existing scratch directory if you want to control where temporary files go.

There is no trip upload, tracking or user account. Only local assets are requested, including flags matched to the itinerary. The server binds to 127.0.0.1, serves an allowlist of files and keeps no request log. Reloading clears the editor. See [credits and suggested attribution](CREDITS.md) before sharing a video.

## Development

- `npm test` runs the licence, lookup, parser, geometry, timing, colour and sound tests.
- `python3 scripts/independent.py /path/to/cities15000.zip` independently checks the six example distances against the original GeoNames archive.
- `python3 scripts/check_video.py output/sample.mp4` checks the supplied sample with FFmpeg and ffprobe. It expects the original itinerary, frame count and sound.
- After exporting the sample, `node scripts/gallery.js` uses FFmpeg and Chrome to rebuild the 12-frame contact sheet and six JPEGs in `output/`, and replaces `docs/preview.jpg`. Its frame choices are specific to the bundled example.
- The product name is the single `productName` value in public/brand.js. The clip title is editable.
- public/story.js controls timing. public/crumple.js folds the paper mesh. public/film.js composes projected routes and souvenirs over public/earth.js. public/export.js writes explicit timestamps. The editor and CLI use the same pipeline.

To rerun the browser checks against the running server on Linux, use `TEST_PORT=4173 node scripts/smoke.js`. To include a silent test export with a sticker photo, pass two file paths after the script name, first a new MP4 destination and then a local JPEG path.

## Licence

The [MIT licence](LICENSE) covers this project’s own code and drawings. The maps, city data, fonts, flags and npm packages keep their own licences and credits. See [CREDITS.md](CREDITS.md) for sources, notices and attribution.
