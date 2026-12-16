# Contributing to Microseasons

Thank you for wanting to help. Microseasons is an almanac written by the places that keep it, so most of the useful help is not code. Pick whatever fits you.

## Without writing code

| You can | How |
| --- | --- |
| Name the seasons of your own ground, or correct a calendar the site drafted | [Season names for my place](https://github.com/samfrons/microseasons/issues/new?template=season-names.yml) |
| Try a lesson with a class, or join the 2027–28 pilot | [Classroom pilot](https://github.com/samfrons/microseasons/issues/new?template=classroom-pilot.yml), or email [contact@microseasons.xyz](mailto:contact@microseasons.xyz) to keep it private |
| Check a figure against its source | Open an issue naming the page, the number and the source. Every number says where it comes from on [/methodology](https://microseasons.xyz/methodology) |
| Suggest a place for the observatory | [Add a place](https://github.com/samfrons/microseasons/issues/new?template=add-a-place.yml) |
| Translate a page or a lesson | Open an issue saying which language; we will set up the files with you |
| Report something broken or untrue | [Something is broken](https://github.com/samfrons/microseasons/issues/new?template=bug.yml) |

A screenshot or a few sentences is plenty. You do not need a GitHub account to write to [contact@microseasons.xyz](mailto:contact@microseasons.xyz).

## With code, data or drawings

1. Look for an issue labelled [good first issue](https://github.com/samfrons/microseasons/labels/good%20first%20issue) or [help wanted](https://github.com/samfrons/microseasons/labels/help%20wanted), or open one describing what you want to change.
2. Fork the repository and make a branch.
3. Run the site: `npm install`, then `npm run dev`, then open http://localhost:3000. No keys are needed.
4. Make your change, then run `npm test`.
5. If you changed a page, build it and run the page checks described in the README and in [TESTING.md](./TESTING.md). They catch sideways scrolling on phones, slow 3D models and pages that download too much.
6. Open a pull request saying what changed and why, with a screenshot for anything visible.

### The rules every page follows

[CLAUDE.md](./CLAUDE.md) holds the working rules, written for anyone (person or program) changing the site. In short:

- **Phones first.** Nothing scrolls sideways from 320 px wide up. Tap targets are at least 44 px.
- **Light to load.** 3D models show a still picture first and load only near the screen. Long pages fold their detail away.
- **Honest numbers.** Say whether a thing is built, measured, modelled or only designed, and never fold that away.
- **Plain words.** Write for a teacher or a neighbour, not for a specialist.

### Adding a place to the observatory

1. Add one entry to `scripts/observatory/places.py`.
2. Run each script in `scripts/observatory/` once (the order and the sources are on [/methodology](https://microseasons.xyz/methodology)). They write one file per place into `src/data/observatory/`.
3. Add the place to `FILES` in `src/lib/scales.ts`.
4. Check the page at a phone width and a desktop width.

## How we work together

- Be kind, and assume good faith. People here come from schools, labs, studios and workshops, and each knows things the others do not.
- Credit people's words and observations the way they ask, and never publish them without permission.
- Disagree about the evidence, not the person.

Anything that makes someone feel unwelcome can be reported privately to [contact@microseasons.xyz](mailto:contact@microseasons.xyz).

## License

By contributing, you agree that your contribution is shared under the project's [MIT License](./LICENSE).
