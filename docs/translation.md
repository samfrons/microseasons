# The site in German

The same system as Aftermine (`samfrons/aftermine`, `src/i18n`), adapted.

- English has no prefix (`/calendar`). German is `/de/calendar`. All pages live in `src/app/[lang]/`; `src/middleware.ts` maps the public address to the folder.
- Words are in `src/i18n/locales/<language>/<page>.ts`. English sets the shape, so a missing German string stops the build. The 72 seasons are in `src/data/berlin-de.ts` and `src/data/microseasons-de.ts`: change them with their English originals.
- Links use `IntentLink` with the English address. It adds `/de` when the reader is on a German page and the target is translated.
- `TRANSLATED_PAGES` in `src/i18n/config.ts` lists what is in German. For any other page, `/de/<page>` sends the reader to the English one, and `EnglishNote` marks links to it with "EN".

## Translating a page

1. Move its words to `locales/en/<page>.ts`, write `locales/de/<page>.ts`, and add both to the `index.ts` files.
2. In the page: `export const generateStaticParams = everyLocale`, metadata from the dictionary with `alternatesFor(lang, path)`, and `<SiteFooter lang={lang} />`. Client components get their strings as props.
3. Add its address to `TRANSLATED_PAGES`, and `/de/<page>` to the lists in `scripts/responsive-audit.js` and `scripts/load-audit.js`.

Species names follow the scientific names in the records, not the English common names. The Wainscott reading is English only.
