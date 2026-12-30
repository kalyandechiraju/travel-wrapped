# Sources and reuse

The [MIT licence](LICENSE) covers Travel Wrapped’s own code and drawings. The maps, city data, fonts, flags and third-party packages retain the terms and credits below.

All cartography, city lookups, fonts, flags, rendering and sound are local. No map tiles are requested.

## Data in this repository

- [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 1:10m data is public domain. The daylight map combines [land](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_land.zip), [minor islands](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_minor_islands.zip) and [lakes](https://naturalearth.s3.amazonaws.com/10m_physical/ne_10m_lakes.zip) as a supersampled coastline mask. [Gray Earth with shaded relief and ocean bottom](https://naturalearth.s3.amazonaws.com/10m_raster/GRAY_HR_SR_OB.zip) supplies the separate relief layer. Both layers cover 16,128 × 8,064 pixels, split into four overlapping sections for WebGL. The shader colours the surface and adds fine grain. To rebuild the bundled layers, extract the three .shp files and GRAY_HR_SR_OB.tif into the same temporary directory and run `sh scripts/atlas.sh /path/to/that/directory` with Node and FFmpeg available. The script writes raw intermediates into that directory.
- [NASA Earth Observatory, Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography-bathymetry/). Reto Stöckli and the NASA Earth Observatory team. [July 2004 topography and bathymetry JPEG](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x21600x10800.jpg). Resampled to 8192 × 4096 and shaded at render time.
- The separate daylight surface texture uses Reto Stöckli and NASA Earth Observatory’s [Blue Marble Next Generation base map](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/). Its [July 2004 JPEG without hill shading](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/world.200407.3x21600x10800.jpg) supplies the local brightness variation in vegetation, exposed ground and snow. The tool resamples to 16,128 × 8,064, brightens dark midtones, splits into four overlapping grayscale JPEGs and combines this detail with the colour map and gentler hill shading. To rebuild the texture, save the source as `base.jpg` in a scratch directory and run `sh scripts/surface.sh /path/to/that/directory` with Node and FFmpeg. Raw intermediates go into that directory.
- [NASA Earth Observatory, Black Marble](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/). [2016 global 3 km colour map](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/imagerecords/144000/144898/BlackMarble_2016_3km.jpg), based on Suomi NPP VIIRS. Resampled to 8192 × 4096. The shader uses the brightness of the red channel for stylised lights.
- The NASA images use the [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). NASA-produced map imagery is generally outside US copyright. Acknowledge NASA Earth Observatory, respect third-party rights and avoid implying endorsement. No NASA insignia or branding is included.
- [GeoNames](https://www.geonames.org/export/) supplies the place records and administrative divisions under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ([licence text](docs/licenses/CC-BY-4.0.txt)). The [source data](https://download.geonames.org/export/dump/) is provided without warranty of accuracy, timeliness or completeness. We changed it by selecting fields and records, filtering alternate names, adding preferred spellings and postal abbreviations, and compacting the result for offline use. Coordinates and identifiers come from the source. Four state or territory labels follow the district authorities for [Sonamarg](https://ganderbal.nic.in/tourist-place/sonamarg/), [Corbett](https://nainital.nic.in/corbett-tiger-reserve/), [Kausani](https://bageshwar.nic.in/tourist-place/kausani/) and [Mukteshwar](https://nainital.nic.in/tourist-place/mukteshwar/). Country display names come from the browser’s Intl data with a few English overrides.

### Rebuild the place index

Normal use needs no data download. For a rebuild, get `cities15000.zip`, `cities500.zip` and the necessary two-letter country ZIPs from the [GeoNames dump](https://download.geonames.org/export/dump/). The first two contain populated places. The country files fill gaps for small villages, islands, countries and sights. The build checks each [curated name](scripts/destinations.tsv) against its expected country and GeoNames ID. Run `python3 scripts/cities.py cities15000.zip cities500.zip path/to/country-files` from the project root. The script lists any missing archives. The source changes over time. The [subdivision table](public/regions.js) uses names and codes from `admin1CodesASCII.txt` with postal codes for the US, Canada and Australia.

Suggested credit to keep with a shared video

> Maps by Natural Earth and NASA Earth Observatory (Blue Marble and Black Marble, adapted). Places adapted from [GeoNames](https://www.geonames.org/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Flags by Panayiotis Lipiridis and contributors, MIT.

## Dependencies installed by npm

The repository includes no npm binaries. Each clone installs the locked packages locally. Exact versions and package sources are in package-lock.json. Notices ship inside the installed packages. Retain them if redistributing the dependencies, including the FFmpeg notices and source information for the AAC worker. The [flag licence](docs/licenses/flag-icons.txt) and [font licence](docs/licenses/barlow.txt) are also included here for the rendered examples.

| Component | Source and terms |
| --- | --- |
| National flags | [flag-icons](https://github.com/lipis/flag-icons), MIT, © 2013 Panayiotis Lipiridis. SVGs are drawn on the stickers and recap. |
| Barlow and Barlow Condensed | [The Barlow Project Authors](https://github.com/jpt/barlow), © 2017, [SIL Open Font License 1.1](https://openfontlicense.org/). Unmodified WOFF2 subsets from [Fontsource](https://fontsource.org/fonts/barlow) via @fontsource/barlow and @fontsource/barlow-condensed. Generic system fonts cover editing and missing glyphs. |
| MP4 and WebCodecs integration | [Mediabunny](https://github.com/Vanilagy/mediabunny), Mozilla Public License 2.0. |
| AAC fallback | [@mediabunny/aac-encoder](https://github.com/Vanilagy/mediabunny/tree/main/packages/aac-encoder), MPL 2.0. Includes an unmodified [FFmpeg](https://github.com/FFmpeg/FFmpeg/commit/60a2818f76dcd1fee3155b1791304af104a0fc1b) WebAssembly build, LGPL 2.1 or later. The package README contains build commands and source provenance. Its licenses/ffmpeg directory contains the notices. |
| Automation | [playwright-core](https://github.com/microsoft/playwright), Apache 2.0. Uses an existing Chrome installation. |
| Formatting | [Prettier](https://github.com/prettier/prettier), MIT. Development only. |
| Transitive type definitions | @types/dom-webcodecs and @types/dom-mediacapture-transform from [DefinitelyTyped](https://github.com/DefinitelyTyped/DefinitelyTyped), MIT. |

### Notices and source code

- The unmodified Mediabunny and AAC packages are copyright © 2026–present, Vanilagy and contributors. They remain under the [Mozilla Public License 2.0](docs/licenses/MPL-2.0.txt). Their matching sources are in `node_modules/mediabunny/src` and `node_modules/@mediabunny/aac-encoder/src` after installation, including the C bridge. Keep their file notices intact.
- The optional AAC worker contains FFmpeg code under the [GNU LGPL 2.1 or later](docs/licenses/COPYING.LGPLv2.1). See the [FFmpeg licence notes](docs/licenses/FFmpeg.md), the exact source revision above and `node_modules/@mediabunny/aac-encoder/README.md` for the commands to rebuild and relink it. This build uses the native FFmpeg AAC encoder without GPL or nonfree components. If distributing a compiled worker yourself, provide the corresponding sources and materials for relinking under those terms. The repository distributes no worker binary.
- Development and type notices include [Apache 2.0](docs/licenses/Apache-2.0.txt), [Playwright’s notice](docs/licenses/playwright-NOTICE.txt), [Prettier’s MIT licence](docs/licenses/prettier.txt) and the [shared MIT notice for both type packages](docs/licenses/dom-types.txt). Keep installed dependencies’ internal notices with the packages, including Playwright’s `lib/*.LICENSE` files and Prettier’s `THIRD-PARTY-NOTICES.md`.
- A separate local Chrome installation runs the editor. The optional gallery and verification scripts use an existing FFmpeg installation. Neither program is distributed here.

## Original work

The six landmark illustrations, flag frames, vehicle drawings, paper effects, header icon, camera and globe shaders are original code here. The sounds are generated from filtered noise, impulses and damped sine waves. There are no downloaded sounds or music. The sample route is fictional.
