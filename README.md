# Microseasons

An open almanac of living ground, written by the places that keep it.

Japan's old almanac cuts the year into 72 microseasons (kō, 七十二候) of about five days, each named for something a person can notice: "East wind melts the ice", "Worms surface". Microseasons rebuilds that almanac as a shared record. A class or a neighbourhood names the seasons of its own ground, reads them from jars of living mud whose bacteria make a small electric current, and sets what it finds beside the satellite and weather record of the same five days.

**Status: concept and working prototype.** The website, the data pipeline, the models and the drawing set exist. No panel has been built and nothing has been measured by this project yet. The first classroom pilot is planned for 2027–28.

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

| Page | What it is |
| --- | --- |
| `/` | The microseason we are in now, what the project is, who it is for, and one real field through a year |
| `/observatory` | One place and one microseason at a time: satellite, weather model, soil map and citizen records side by side, with what none of them saw. Each microseason has its own address |
| `/observatory/instrument` | A single screen from the year 801 to 2044: which records exist for a place, a year and a microseason |
| `/observatory/v2` | A concept model of the standing calendar |
| `/calendar` | All 72 microseasons, with today's marked |
| `/installation` | How one panel is built, how seventy-two are joined, every drawing, and the design run through a year at four places |
| `/classroom` | The classroom blueprint: kit, reading record, term plan, lessons and safety |
| `/methodology` | Which numbers are measured, which are modelled, how each is worked out, and what would change the answer |
| `/about` | Why the project exists, who it is for, and what is built so far |
| `/generate` | Draft the 72 seasons of your own place |
| `/las` | A fellowship application built on the project: the call, how the project answers it, and the plan for one year |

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
- The open record of microbial electrochemistry: [MESSAI](https://messai.io).

## Contributing

Contributions are welcome. Open an issue or a pull request.

## License

This project is open source and available under the MIT License.
