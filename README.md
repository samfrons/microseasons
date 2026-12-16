<p align="center"><img src="src/app/icon.svg" alt="" width="72" height="72"></p>

<h1 align="center">Microseasons</h1>

<p align="center"><em>An open almanac of living ground, written by the places that keep it.</em></p>

<p align="center">
  <a href="https://microseasons.xyz"><img alt="Live site: microseasons.xyz" src="https://img.shields.io/badge/live_site-microseasons.xyz-dcfa3c?style=flat-square&labelColor=111111"></a>
  <a href="./LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-111111?style=flat-square"></a>
  <img alt="Status: working prototype, installation not built" src="https://img.shields.io/badge/status-working_prototype-111111?style=flat-square">
  <a href="./CONTRIBUTING.md"><img alt="Contributions welcome" src="https://img.shields.io/badge/contributions-welcome-dcfa3c?style=flat-square&labelColor=111111"></a>
</p>

<p align="center">
  <a href="https://microseasons.xyz/generate"><b>Make a calendar for your town</b></a> ·
  <a href="#start-here">Start here</a> ·
  <a href="#what-is-on-the-site">The site</a> ·
  <a href="#run-it-on-your-own-computer">Run it</a> ·
  <a href="#make-it-your-own">Make it your own</a> ·
  <a href="./CONTRIBUTING.md">Contribute</a>
</p>

<p align="center">
  <a href="https://microseasons.xyz/observatory"><img src="docs/screenshots/observatory.jpg" alt="The Microseasons observatory: 72 lit panels hung in three rings in a dark hall, one for each five-day season, with a year of satellite looks at a field in Berlin drawn above them" width="100%"></a>
</p>

Japan's old almanac cuts the year into 72 microseasons (kō, 七十二候) of about five days, each named for something a person can notice: "East wind melts the ice", "Worms surface". Microseasons rebuilds that almanac as a shared, open record. A class or a neighbourhood names the seasons of its own ground, reads them from jars of living mud whose bacteria make a small electric current, and sets what it finds beside the satellite and weather record of the same five days.

> [!NOTE]
> **Where it stands.** *Working now:* the website, the Berlin calendar, the calendar maker, the observatory and the data scripts, all on open satellite, weather, soil and citizen records. *Designed, not built:* the installation and the mud cells. No panel has been built and nothing has been measured by this project yet. The first classroom pilot is planned for 2027–28.

## Start here

Pick the line that sounds most like you. Each one says what you can use today, where it is, and what would help most.

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🏫 Teachers and schools</h3>
      <p>Four lessons written out in full (ages 11–18), a kit list, an eight-fact reading record and a term plan, all free to use and change.</p>
      <ul>
        <li>Read: <a href="https://microseasons.xyz/classroom">/classroom</a></li>
        <li>Join the 2027–28 pilot: <a href="https://github.com/samfrons/microseasons/issues/new?template=classroom-pilot.yml">tell us about your class</a> or email <a href="mailto:contact@microseasons.xyz?subject=Microseasons%20classroom%20pilot">contact@microseasons.xyz</a></li>
        <li>Helps most: trying a lesson and telling us what went wrong; translations</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🌱 Neighbourhoods and naturalists</h3>
      <p>Type a town and get its 72 seasons at once, drafted from public weather, wildlife sightings and holidays. Then correct it from what you know.</p>
      <ul>
        <li>Try: <a href="https://microseasons.xyz/generate">/generate</a> (no account, nothing to pay)</li>
        <li>Compare with the old Japanese names: <a href="https://microseasons.xyz/calendar">/calendar</a></li>
        <li>Helps most: <a href="https://github.com/samfrons/microseasons/issues/new?template=season-names.yml">season names for your own ground</a>, and saying where a draft is wrong</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔬 Scientists and data people</h3>
      <p>Every number on the site says whether it is measured, modelled, from the literature or assumed. The data is rebuilt from source by scripts in this repository.</p>
      <ul>
        <li>Read: <a href="https://microseasons.xyz/methodology">/methodology</a> and <a href="https://microseasons.xyz/observatory">/observatory</a></li>
        <li>Data: <a href="src/data/observatory/"><code>src/data/observatory/</code></a>, built by <a href="scripts/observatory/"><code>scripts/observatory/</code></a></li>
        <li>Mud-cell models and their tests: <a href="src/lib/bio/"><code>src/lib/bio/</code></a></li>
        <li>Helps most: checking a figure, <a href="https://github.com/samfrons/microseasons/issues/new?template=add-a-place.yml">adding a place</a>, field readings</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🎨 Artists, museums and makers</h3>
      <p>A living instrument you can build: the full drawing set, an exploded model of one panel, a standing version for a smaller room, and the year run through at four places.</p>
      <ul>
        <li>See: <a href="https://microseasons.xyz/installation">/installation</a> and <a href="https://microseasons.xyz/standing-calendar">/standing-calendar</a></li>
        <li>Drawings as checked specs: <a href="src/lib/twin/"><code>src/lib/twin/</code></a>, notes in <a href="docs/DIGITAL_TWIN.md"><code>docs/DIGITAL_TWIN.md</code></a></li>
        <li>Helps most: a venue that wants to host it; building one panel and reporting back</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🔧 Engineers and hardware people</h3>
      <p>Open drawings and an open account of what microbial fuel cells have really done in the literature, with the ranges the design expects.</p>
      <ul>
        <li>Hardware notes: <a href="docs/HARDWARE_IMPLEMENTATION_GUIDE.md"><code>docs/HARDWARE_IMPLEMENTATION_GUIDE.md</code></a>, <a href="docs/LED_SPECIFICATIONS.md"><code>docs/LED_SPECIFICATIONS.md</code></a></li>
        <li>LED controller firmware (ESP32): <a href="firmware/"><code>firmware/</code></a></li>
        <li>Helps most: reviewing the electrical and water loops before anything is cut</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>💻 Developers</h3>
      <p>A Next.js and TypeScript site with three.js models, built to work on a cheap phone and without any keys.</p>
      <ul>
        <li>Run it: <a href="#run-it-on-your-own-computer">two commands</a></li>
        <li>Rules every page follows: <a href="CLAUDE.md"><code>CLAUDE.md</code></a>; tests: <a href="TESTING.md"><code>TESTING.md</code></a></li>
        <li>Helps most: <a href="https://github.com/samfrons/microseasons/labels/good%20first%20issue">good first issues</a>, moving the calendar writer fully onto open models, speed on slow phones</li>
      </ul>
    </td>
  </tr>
</table>

## What is on the site

<table>
  <tr>
    <td width="50%"><a href="https://microseasons.xyz/"><img src="docs/screenshots/home.jpg" alt="The home page: 'The year in 72 short seasons', with today's season in the old Japanese calendar beside the same days named again for a field in Berlin"></a><br><sub><b>Home</b>: today's season in Japan's old calendar, beside the same five days named again for one field in Berlin.</sub></td>
    <td width="50%"><a href="https://microseasons.xyz/generate"><img src="docs/screenshots/make-your-own.jpg" alt="The calendar maker: 'The 72 seasons of where you live', a box for a town name and a colour wheel of 72 seasons for an example place"></a><br><sub><b>Make your own</b>: name a town and its 72 seasons appear, drafted from public records.</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="https://microseasons.xyz/calendar"><img src="docs/screenshots/calendar.jpg" alt="The 72-season calendar drawn as a coloured ring, with today's season, 'Springtails in the frost', at its centre"></a><br><sub><b>The calendar</b>: all 72 seasons as a ring, read for Berlin or in the traditional Japanese names.</sub></td>
    <td width="50%"><a href="https://microseasons.xyz/observatory/instrument"><img src="docs/screenshots/instrument.jpg" alt="The observatory instrument: one season's measurements on the left, the hall of panels in the middle, what the panel is made of on the right, and a timeline of which records exist from 801 to 2044 below"></a><br><sub><b>The instrument</b>: which records exist for a place, a year and a season, from 801 to 2044.</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="https://microseasons.xyz/installation"><img src="docs/screenshots/installation.jpg" alt="The installation page: 'A room of 72 living panels, one for each season', with models of the hall, the standing version and one panel"></a><br><sub><b>Living installation</b>: one panel taken apart, put together, and joined into seventy-two. A design, not yet built.</sub></td>
    <td width="50%"><a href="https://microseasons.xyz/standing-calendar"><img src="docs/screenshots/standing-calendar.jpg" alt="The standing calendar: a 3D model of 36 small panels in a lit grid on an open steel stand, with today's panel and its weather beside it"></a><br><sub><b>Standing calendar</b>: the whole year as one object on an open steel stand.</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="https://microseasons.xyz/classroom#lessons"><img src="docs/screenshots/classroom.jpg" alt="The classroom page: 'Four lessons, written out in full', listing 'A battery powered by mud', 'Sun-powered bacteria' and 'Ohm's law and the best load' with ages and times"></a><br><sub><b>Classroom</b>: four lessons in full, a kit, a reading record and a term plan.</sub></td>
    <td width="50%"><a href="https://microseasons.xyz/methodology"><img src="docs/screenshots/methodology.jpg" alt="The methodology page: 'Where every number comes from, and how far to trust it'"></a><br><sub><b>Methodology</b>: which numbers are measured, which are modelled, and what would change the answer.</sub></td>
  </tr>
  <tr>
    <td width="50%"><a href="https://microseasons.xyz/loop"><img src="docs/screenshots/cycle.jpg" alt="The Microseasons cycle: eight coloured stages in a wheel, from Observe through Interpret, Identify, Co-design, Intervene, Measure, Learn and Adapt, around 'Ecological wellbeing'"></a><br><sub><b>The cycle</b>: eight stages of looking after a place, starting and ending with observing.</sub></td>
    <td width="50%"><a href="https://microseasons.xyz/about"><img src="docs/screenshots/about.jpg" alt="The about page: 'An almanac of living ground' over a blue cyanotype of seaweed by Anna Atkins"></a><br><sub><b>About</b>: why the project exists, who it is for, and what is built so far.</sub></td>
  </tr>
  <tr>
    <td colspan="2">
      <p align="center">
        <img src="docs/screenshots/phone-home.jpg" alt="The home page on a phone" width="23%">
        <img src="docs/screenshots/phone-make-your-own.jpg" alt="The calendar maker on a phone" width="23%">
        <img src="docs/screenshots/phone-calendar.jpg" alt="The calendar on a phone" width="23%">
        <img src="docs/screenshots/phone-observatory.jpg" alt="The observatory and its hall of panels on a phone" width="23%">
      </p>
      <p align="center"><sub><b>On a phone</b>: every page works from 320 px wide, and the 3D models load only when you reach them.</sub></p>
    </td>
  </tr>
</table>

<details>
<summary><b>Every page, and what it is for</b></summary>

| Page | What it is |
| --- | --- |
| [`/`](https://microseasons.xyz/) | The season we are in now, in Japan and in Berlin, and what comes next |
| [`/generate`](https://microseasons.xyz/generate) | Make the 72 seasons of your own place, with how far each has moved in thirty years |
| [`/calendar`](https://microseasons.xyz/calendar) | All 72 seasons, read for Berlin or in the traditional Japanese names |
| [`/observatory`](https://microseasons.xyz/observatory) | One place and one season at a time: satellite, weather model, soil map and citizen records side by side, with what none of them saw |
| [`/observatory/instrument`](https://microseasons.xyz/observatory/instrument) | A single screen from the year 801 to 2044: which records exist for a place, a year and a season |
| [`/methodology`](https://microseasons.xyz/methodology) | Which numbers are measured, which are modelled, how each is worked out, and what would change the answer |
| [`/installation`](https://microseasons.xyz/installation) | How one panel is built, how seventy-two are joined, every drawing, and the design run through a year at four places |
| [`/standing-calendar`](https://microseasons.xyz/standing-calendar) | The standing version: the whole year as one object on an open steel stand |
| [`/classroom`](https://microseasons.xyz/classroom) | Kit, reading record, term plan, four full lessons, safety, and how to join the pilot |
| [`/overview`](https://microseasons.xyz/overview) | Every part of the project in two sentences, with a picture of each |
| [`/living-rhythms`](https://microseasons.xyz/living-rhythms) | The idea on one page: the seasons are moving, but not everything moves together |
| [`/loop`](https://microseasons.xyz/loop) | The Microseasons cycle: eight stages of looking after a place |
| [`/about`](https://microseasons.xyz/about) | Why the project exists, who it is for, and what is built so far |

</details>

## Why

Most of what we are told about the seasons now arrives from far away: a satellite pass, a weather model, a forecast on a phone. These instruments miss almost everything small: the soil, the first frost on one field, what a neighbour has watched for thirty years. In the prototype's data, NASA's vegetation product got a usable look at one Berlin field in 20 of 72 microseasons.

Microseasons puts near knowledge on the same page as the far kind, labels each item as what it is (measured, modelled, witnessed or guessed), and shows what nobody saw.

## Open, and owned where it is kept

- **Everything is open.** The code, data, drawings, lessons and review rules are in this repository under the [MIT License](./LICENSE).
- **Every number is labelled** as a design figure, from the literature, assumed, or measured.
- **The models are small.** The ones that turn a soil temperature into an expected voltage live in [`src/lib/bio/`](src/lib/bio/) and run in a browser or at build time.
- **No company in the middle.** The calendar maker drafts a place's 72 seasons by fixed rules from free public records (NASA POWER weather, iNaturalist and GBIF sightings, public holidays, OpenStreetMap), with no key and no cost. Rewording a calendar in a chosen voice is optional, and can run on a model on your own computer through [Ollama](https://ollama.com) as well as on a paid hosted one. The aim is that no community has to rent its understanding of its own ground from a closed company.

## Run it on your own computer

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. Every page works without any keys.

<details>
<summary><b>Optional features and their settings</b></summary>

Copy `.env.local.example` to `.env.local`. Each setting is explained in that file.

| Feature | What it needs |
| --- | --- |
| Sign-in and saved calendars | A free [Supabase](https://supabase.com) project (see [`docs/accounts.md`](docs/accounts.md)) |
| Rewording a calendar in another voice, on your own computer | [Ollama](https://ollama.com) and `CALENDAR_WRITER=ollama`: free, no key, slower |
| Rewording on a hosted model | An Anthropic key, or any free "chat completions" service (Gemini, Groq, OpenRouter) |
| Trying the page with sample text | `CALENDAR_WRITER=sample` (only with `npm run dev`) |

</details>

<details>
<summary><b>Build, test and check</b></summary>

```bash
npm run build && npm run start   # production build
npm test                         # unit tests
npm run test:e2e                 # browser tests
```

Before calling any change to a page done, with a production build running on port 3100:

```bash
npm run test:responsive      # no sideways scroll or page errors, 320 to 1440 px
npm run test:mobile-models   # every 3D model drawn on a slow phone within 8 s
npm run test:hero-overlap    # on phones, nothing covers the model in the home page hero
npm run test:load            # per page: time to first picture, kB fetched, words shown
```

See [TESTING.md](./TESTING.md) and [CLAUDE.md](./CLAUDE.md) for the working rules.

</details>

## Make it your own

Microseasons is meant to be copied. A school, a garden or a museum can run its own almanac for its own ground.

1. **Fork this repository** and run it as above.
2. **Add your place to the observatory.** Add one entry to [`scripts/observatory/places.py`](scripts/observatory/places.py), run each script in [`scripts/observatory/`](scripts/observatory/) once, and add a line to `FILES` in [`src/lib/scales.ts`](src/lib/scales.ts). The sources, the commands and their limits are on [`/methodology`](https://microseasons.xyz/methodology).
3. **Write your own 72 names.** Start from a draft at [`/generate`](https://microseasons.xyz/generate), then correct it from what the people who live there have seen.
4. **Put it online.** Any host that runs Next.js works; the live site runs on Vercel.

If you do this, [tell us](https://github.com/samfrons/microseasons/issues/new?template=add-a-place.yml): we would like to list every place that keeps one.

<details>
<summary><b>Reproduce the data</b></summary>

The observatory's data files are built by the scripts in `scripts/observatory/`, one per source, from a single table of places (`places.py`). Adding a place is one entry there and one run of each script.

```bash
npx jest src/lib/bio src/lib/__tests__/analysis.test.ts   # the models and every number on the methodology page
```

</details>

<details>
<summary><b>How it is built</b></summary>

Next.js 14 (App Router) and TypeScript, Tailwind CSS, three.js with React Three Fiber for the models, Framer Motion, Zustand, Supabase for accounts, and Python scripts for the data.

```
src/app/                 pages
src/components/          Home, Observatory, DigitalTwin, Schematics, Commons, …
src/lib/almanac/         the calendar maker: records, rules and writers
src/lib/bio/             the mud-cell and calendar models, their ranges and tests
src/lib/twin/            the drawing sheets as checked specs
src/data/observatory/    the built data files
scripts/observatory/     the scripts that build them
docs/                    the digital twin, hardware and LED notes, screenshots
firmware/                LED controller firmware (ESP32)
supabase/                database tables and sign-in emails
```

</details>

## Contributing

Every kind of help is welcome, not only code: a lesson tried in a real classroom, a season named for your street, a figure checked against its source, a translation. Start with [CONTRIBUTING.md](./CONTRIBUTING.md), [open an issue](https://github.com/samfrons/microseasons/issues/new/choose), or write to [contact@microseasons.xyz](mailto:contact@microseasons.xyz).

## Citing

If you use the data, the models or the lessons in your own work, please cite this repository. GitHub's "Cite this repository" button (from [`CITATION.cff`](./CITATION.cff)) gives the reference in APA and BibTeX.

## Sources and credit

- The 72 kō: the Japanese almanac, revised for Japan by Shibukawa Shunkai. The English names closely follow a 2015 rendering by Nippon.com and will be re-translated or licensed before this leaves prototype.
- Satellite, weather, soil, station and citizen records: cited one by one, with licences, under Sources on `/observatory` and on `/methodology`.
- Plates: Anna Atkins, cyanotypes, 1843–54, The Metropolitan Museum of Art, Open Access.

## License

[MIT](./LICENSE). The records from outside sources keep their own licences, listed on `/methodology`.
