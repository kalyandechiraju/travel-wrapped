# Travel video maker

Turn a list of trips into a vertical MP4 on your computer. No account, API key, paid service or remote map server. Use Node.js 20+ with npm and a recent desktop Google Chrome with WebGL 2 and H.264 WebCodecs. Tested on Linux with Node 22 and Chrome 159.

## Open it

1. In the cloned folder run `npm ci && npm start`. The first install downloads packages from npm. Later launches need only `npm start`.
2. Open [127.0.0.1:4173](http://127.0.0.1:4173) in Chrome. Paste trips, check the matches and title, then choose **Export MP4**. Press Ctrl+C in the terminal to stop the server.

If the port is busy, run `PORT=4174 npm start` on Linux and use the printed address. Use the loopback server. Opening the HTML as a file will not work.

Choose **Cinematic** or **Cut paper**. Open **Check route & photos** and use **Add photo** to put a JPEG, PNG or WebP into a destination sticker. Photos are centre-cropped, limited to 15 MB each, reused across repeat visits and held only in this tab. The sample uses original illustrated landmarks for six cities. Other cities use a national flag.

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

Arrows, “to”, spaced hyphens, bullets, leading ISO dates, tabs and simple unquoted CSV rows such as `Paris,London,train` work. A chain like `Rome → Paris → London` becomes two legs. Lines starting with # are comments. Disconnected legs are allowed. There is no automatic leg across a gap. Free-form prose, tickets and airport codes are outside this format.

Search is local across 31,854 GeoNames entries. Names ignore accents and case. For duplicates the largest matching population comes first. **Check route & photos** opens for ambiguous names. Select a different match or type a qualifier, such as `Paris, US-TX`, `Paris, FR` or `Springfield, US-IL`. The editor can write an exact identifier such as `Paris [4717560]`. The command uses the default for unresolved choices and prints a warning. Unknown, malformed and coincident stops block export. Split lists longer than 60 legs. The encoded video is held in memory.

The labels show city-centre distances on a sphere of radius 6,371.0088 km. Totals round once after summing. Countries count distinct GeoNames country or territory codes. Routes are illustrative great-circle paths, including cars, trains and boats. They can cross water or land. Under 200 km a marked schematic keeps the vehicle visible. The end globe shows the visible hemisphere and up to four labels. The light direction is art-directed. The maps are historical composites, independent of the date of travel.

## Command for people and agents

After `npm ci`, save a text file in the format above and run this from the repository root. No separate running server is needed.

```sh
npm run export -- sample.txt output/sample.mp4 "East to West"
```

Use a new output path for each run. Append `--silent` after the quoted title for video only. The command starts a temporary loopback server and drives the same page and export button in installed Chrome. On Linux use `CHROME_PATH=/absolute/path/to/chrome` for a nonstandard binary. To limit rendering to four CPUs on this machine, prepend `taskset -c 0-3` to the command. Set TMPDIR and npm_config_cache to an existing scratch directory if you want to control where temporary files go.

There is no trip upload, tracking or user account. Only local assets are requested, including flags matched to the itinerary. The server binds to 127.0.0.1, serves an allowlist of files and keeps no request log. Reloading clears the editor. See [credits and suggested attribution](CREDITS.md) before sharing a video.

## Development

- `npm test` runs the parser, geometry, timing, colour and sound tests.
- `python3 scripts/independent.py /path/to/cities15000.zip` independently checks the six example distances against the original GeoNames archive.
- `python3 scripts/check_video.py output/sample.mp4` checks the supplied sample with FFmpeg and ffprobe. It expects the original itinerary, frame count and sound.
- The neutral working title is the single `workingTitle` value in public/main.js. The clip title is editable.
- public/story.js controls timing. public/film.js composes projected routes and souvenirs over public/earth.js. public/export.js writes explicit timestamps. The editor and CLI use the same pipeline.

This is a local draft. No project licence, public repository or hosting has been approved.

To rerun the browser checks against the running server on Linux, use `TEST_PORT=4173 node scripts/smoke.js`. To include a silent test export with a sticker photo, pass two file paths after the script name, first a new MP4 destination and then a local JPEG path.
