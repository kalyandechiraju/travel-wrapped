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

You can also paste one city per line for a continuous route. Use an arrow or “to” for a single trip, or ↔ for a return. A chain like `Rome → Paris → London` becomes two trips. Independent rows stay separate. Lines starting with # are comments. Bullets, transport emoji, tabs and leading dates such as `2025-03-04` and `12/03/2025` are accepted. Dates are ignored. The tool does not read tickets, airport codes or arbitrary prose.

A CSV can have an optional date first and transport last. Quote any field containing a comma. Keep each row on one line.

```csv
Date,From,To,Mode
2025-03-04,"Paris, France","London, UK",train
2025-03-10,"London, UK","San Francisco, CA",plane
```

Search is offline across 31,880 GeoNames places and filtered alternate names. Names ignore accents and case. Check the matched cities and countries above **Check route & photos**. For namesakes, use the dropdown or specify a flag, country, US state or region such as `Paris 🇫🇷`, `Paris, US-TX` or `Springfield, US-IL`. Use the full region code when a two-letter state abbreviation is also a country. The editor can write an exact identifier such as `Paris [4717560]`.

Common travel names have a few curated defaults, then exact city names take priority over alternate names, with larger places first within each group. Goa uses Panjim, Bali uses Denpasar and Santorini uses Firá. These are city-centre approximations. Other names may also need correction. The CLI prints the matches and warns about multiple choices. Unknown, malformed and coincident stops block export. Split lists longer than 60 trips. The encoded video is held in memory.

The labels show city-centre distances on a sphere of radius 6,371.0088 km. Totals round once after summing. Countries count distinct GeoNames country or territory codes. Routes are illustrative great-circle paths, including cars, trains and boats. They can cross water or land. Under 200 km a marked schematic keeps the vehicle visible. The end globe shows the visible hemisphere and up to eight labels that fit without overlapping. Daylight keeps north close to the top of the frame. The night lighting, relief colours and fine texture are illustrative. The maps are historical composites, independent of the date of travel.

## Command for people and agents

After `npm ci`, save a text file in the format above and run this from the repository root. No separate running server is needed.

```sh
npm run export -- sample.txt output/sample.mp4 "East to West" --credit
```

Use a new output path for each run. The title is optional. Use `--silent` for video only. Include `--credit` to show the demo intro and credit. Both flags work with or without a title. The command starts a temporary loopback server and drives the same page and export button in installed Chrome. On Linux use `CHROME_PATH=/absolute/path/to/chrome` for a nonstandard binary. To limit rendering to four CPUs on Linux, prepend `taskset -c 0-3` to the command. Set TMPDIR and npm_config_cache to an existing scratch directory if you want to control where temporary files go.

There is no trip upload, tracking or user account. Only local assets are requested, including flags matched to the itinerary. The server binds to 127.0.0.1, serves an allowlist of files and keeps no request log. Reloading clears the editor. See [credits and suggested attribution](CREDITS.md) before sharing a video.

## Development

- `npm test` runs the parser, geometry, timing, colour and sound tests.
- `python3 scripts/independent.py /path/to/cities15000.zip` independently checks the six example distances against the original GeoNames archive.
- `python3 scripts/check_video.py output/sample.mp4` checks the supplied sample with FFmpeg and ffprobe. It expects the original itinerary, frame count and sound.
- After exporting the sample, `node scripts/gallery.js` uses FFmpeg and Chrome to rebuild the 12-frame contact sheet and six JPEGs in `output/`, and replaces `docs/preview.jpg`. Its frame choices are specific to the bundled example.
- The product name is the single `productName` value in public/brand.js. The clip title is editable.
- public/story.js controls timing. public/crumple.js folds the paper mesh. public/film.js composes projected routes and souvenirs over public/earth.js. public/export.js writes explicit timestamps. The editor and CLI use the same pipeline.

To rerun the browser checks against the running server on Linux, use `TEST_PORT=4173 node scripts/smoke.js`. To include a silent test export with a sticker photo, pass two file paths after the script name, first a new MP4 destination and then a local JPEG path.

## Licence

The [MIT licence](LICENSE) covers this project’s own code and drawings. The maps, city data, fonts, flags and npm packages keep their own licences and credits. See [CREDITS.md](CREDITS.md) for sources, notices and attribution.
