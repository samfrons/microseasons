<p align="center"><img src="src/app/icon.svg" alt="" width="72" height="72"></p>

<h1 align="center">Microseasons</h1>

<p align="center"><em>An open almanac of living ground, written by the places that keep it.</em></p>

<p align="center">
  <a href="#what-is-on-the-site">The site</a> ·
  <a href="#the-classroom-edition">Classroom</a> ·
  <a href="#run-it">Run it</a> ·
  <a href="#reproduce-the-data">Data</a> ·
  <a href="mailto:contact@microseasons.xyz">contact@microseasons.xyz</a>
</p>

<p align="center">
  <img src="docs/screenshots/home.jpg" alt="The Microseasons home page: today's microseason, 'Cold sets in, winter begins', over a render of the 72-panel installation" width="100%">
</p>

Japan's old almanac cuts the year into 72 microseasons (kō, 七十二候) of about five days, each named for something a person can notice: "East wind melts the ice", "Worms surface". Microseasons rebuilds that almanac as a shared record. A class or a neighbourhood names the seasons of its own ground, reads them from jars of living mud whose bacteria make a small electric current, and sets what it finds beside the satellite and weather record of the same five days.

> **Status: concept and working prototype.** The website, the data pipeline, the models and the drawing set exist. No panel has been built and nothing has been measured by this project yet. The first classroom pilot is planned for 2027–28.

## Why

Most of what we are told about the seasons now arrives from far away: a satellite pass, a weather model, a forecast on a phone. These instruments miss almost everything small: the soil, the first frost on one field, what a neighbour has watched for thirty years. In the prototype's data, NASA's vegetation product got a usable look at one Berlin field in 20 of 72 microseasons.

Microseasons puts near knowledge on the same page as the far kind, labels each item as what it is (measured, modelled, witnessed or guessed), and shows what nobody saw.

## Who it is for

- **Citizens and schools** name the seasons of their own street and measure the ground under it. Their words stay theirs, and their readings count as science.
- **Ecologists and naturalists** set what they see in the field beside the satellite record of the same five days.
- **Scientists** get readings from school grounds, gardens and river banks no laboratory would reach, each with the conditions that make it comparable.
- **Artists and museums** get a living instrument, an open dataset and the drawings to build a calendar of their own.
- **Engineers and industry** get open drawings and an open record of what microbial fuel cells have really done.

## Open, and owned where it is kept

- The data, code, drawings, lessons and review rules are open.
- Every number says whether it is a design figure, from the literature, assumed or measured.
- The models that turn a soil temperature into an expected voltage are small and open (`src/lib/bio/`), and run in a browser or at build time.
- One part is not there yet: the tool that drafts a place's 72 seasons (`/generate`) calls a hosted commercial language model. The aim is to move it to an open model a school or a museum can run on its own computer, so that no community rents its understanding of its own ground from a closed company.

## What is on the site

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/observatory.jpg" alt="The observatory: the 72 panels in three rings, with a year of satellite looks for Berlin"><br><sub><b>Observatory</b>: one place and one microseason at a time, with what no record saw.</sub></td>
    <td width="50%"><img src="docs/screenshots/calendar.jpg" alt="The 72-season calendar, read for Tempelhofer Feld in Berlin"><br><sub><b>72-season calendar</b>: all 72, read again for one field in Berlin.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/installation.jpg" alt="The installation page: an exploded 3D model of one panel with its parts numbered"><br><sub><b>Installation</b>: one panel taken apart, put together, and joined into seventy-two.</sub></td>
    <td width="50%"><img src="docs/screenshots/classroom.jpg" alt="The classroom page with the first lesson, 'A battery powered by mud', opened"><br><sub><b>Classroom</b>: the kit, the reading record, a term plan and four full lessons.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/standing-calendar.jpg" alt="The standing calendar: 72 panels of culture over mud in a lit grid on an open steel stand, with today's panel and its facts beside it"><br><sub><b>Standing calendar</b>: the whole year as one object on an open steel stand.</sub></td>
    <td width="50%"><img src="docs/screenshots/methodology.jpg" alt="The methodology page: where every number comes from, and how far to trust it"><br><sub><b>Methodology</b>: which numbers are measured, which are modelled, and why.</sub></td>
  </tr>
  <tr>
    <td colspan="2">
      <p align="center">
        <img src="docs/screenshots/phone-home.jpg" alt="The home page on a phone" width="24%">
        <img src="docs/screenshots/phone-classroom.jpg" alt="The classroom lessons on a phone" width="24%">
      </p>
      <sub><b>On a phone</b>: every page works from 320 px wide.</sub>
    </td>
  </tr>
</table>


| Page | What it is |
| --- | --- |
| `/` | The microseason we are in now, what the project is, who it is for, and one real field through a year |
| `/observatory` | One place and one microseason at a time: satellite, weather model, soil map and citizen records side by side, with what none of them saw. Each microseason has its own address |
| `/observatory/instrument` | A single screen from the year 801 to 2044: which records exist for a place, a year and a microseason |
| `/standing-calendar` | The standing calendar: the whole year as one object on an open steel stand, as a 3D model you can turn |
| `/calendar` | All 72 microseasons, with today's marked |
| `/installation` | How one panel is built, how seventy-two are joined, every drawing, and the design run through a year at four places |
| `/classroom` | The classroom blueprint: kit, reading record, term plan, four full lessons, safety, and how to join the pilot |
| `/methodology` | Which numbers are measured, which are modelled, how each is worked out, and what would change the answer |
| `/about` | Why the project exists, who it is for, and what is built so far |
| `/generate` | Draft the 72 seasons of your own place |
| `/las` | A fellowship application built on the project: the call, how the project answers it, and the plan for one year |

## The classroom edition

`/classroom` is everything a teacher needs on one page: how it works, the kit, what to expect from a cell, the eight-fact reading record, a term plan, safety, and four lessons written out in full (goal, materials, timed steps, a prediction to make first, and a short quiz with answers):

| Lesson | Ages | Time |
| --- | --- | --- |
| A battery powered by mud | 11–14 | 35 min |
| Sun-powered bacteria | 11–14 | 40 min |
| Ohm's law and the best load | 14–18 | 60 min |
| Uncertainty in field readings | older students and teachers | 60 min |

**Pilot it with your class (2027–28).** Email [contact@microseasons.xyz](mailto:contact@microseasons.xyz?subject=Microseasons%20classroom%20pilot) with your school, your students' ages and roughly where your ground is.

## Run it

Node.js 18 or newer.

```bash
npm install
npm run dev          # http://localhost:3000
```

The pages work without any keys. Two optional features need them (copy `.env.local.example` to `.env.local`): sign-in and saved calendars use Supabase, and `/generate` needs a language-model API key.

```bash
npm run build && npm run start   # production build
npm test                         # unit tests (jest)
npm run test:e2e                 # browser tests (Playwright)
```

Before calling interface work done:

```bash
npm run build && npx next start -p 3100 &
npm run test:responsive      # fails on sideways scroll or page errors, 320 to 1440 px
npm run test:mobile-models   # every 3D model drawn on a throttled phone within 8 s
```

See [TESTING.md](./TESTING.md) and [CLAUDE.md](./CLAUDE.md) for the working rules.

## Reproduce the data

The observatory's data files are built by the scripts in `scripts/observatory/`, one per source, from a single table of places (`places.py`). Adding a place is one entry there and one run of each script. The commands, the sources and their limits are on the `/methodology` page.

```bash
npx jest src/lib/bio src/lib/__tests__/analysis.test.ts   # the models and every number on the methodology page
```

## How it is built

Next.js 14 (App Router) and TypeScript, Tailwind CSS, three.js with React Three Fiber for the models, Framer Motion, Zustand, and Python scripts for the data.

```
src/app/                 pages
src/components/          Home, Observatory, DigitalTwin, Schematics, Commons, …
src/lib/bio/             the mud-cell and calendar models, their ranges and tests
src/lib/twin/            the drawing sheets as checked specs
src/data/observatory/    the built data files
scripts/observatory/     the scripts that build them
docs/                    the digital twin, hardware and LED notes
firmware/                LED controller firmware
```

## Sources and credit

- The 72 kō: the Japanese almanac, revised for Japan by Shibukawa Shunkai. The English names closely follow a 2015 rendering by Nippon.com and will be re-translated or licensed before this leaves prototype.
- Satellite, weather, soil, station and citizen records: cited one by one, with licences, under Sources on `/observatory` and on `/methodology`.
- Plates: Anna Atkins, cyanotypes, 1843–54, The Metropolitan Museum of Art, Open Access.

## Contributing

Contributions are welcome: [open an issue](https://github.com/samfrons/microseasons/issues) or a pull request at [github.com/samfrons/microseasons](https://github.com/samfrons/microseasons), or write to [contact@microseasons.xyz](mailto:contact@microseasons.xyz).

## License

This project is open source and available under the MIT License.
