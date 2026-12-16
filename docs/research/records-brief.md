# Turning research notes into records for /dissonance

The notes in `research_notes/` are the source. The page at `/dissonance` is
drawn from JSON files in `src/data/dissonance/`, one per part of the world
(`land`, `ocean`, `earth`, `water`, `human`) plus `overview.json`. This file
says how to write them.

## The form

- The exact shape is the `Entry`, `Reference`, `SystemFile` and `Overview`
  types in `src/lib/dissonanceTerms.ts`. Read that file first.
- A complete worked example of one system file is
  `src/data/dissonance/sample.example.json`. Copy its shape, not its content.
- Word limits are `LIMITS` in `src/lib/dissonance.ts`. They are checked.
- A system file is `{ "entries": [...], "references": [...] }`. Every entry's
  `system` is the file's own name.
- Check your file with
  `npx jest src/data/__tests__/dissonance.test.ts -t "<name>.json"`
  (for the overview, `-t "overview.json"`) and fix it until that test passes.
  Other files' tests are not yours to fix.

## What goes in each field

- `name`: what a reader would call it, not a paper title. Nine words at most.
- `oneLine`: the whole case in one sentence, concrete, with the place and the
  species or thing named.
- `kind`: be strict. `timing` only when two things that kept time with each
  other now happen at different times. A warming trend is `trend`; a store
  being used up (groundwater, soil carbon, peat) is `stock`; a system that can
  switch state is `threshold`; something people add (light, noise, nitrogen,
  particles) is `pressure`.
- `figure`: the single best number, in the source's own terms, with its
  reference. `value` is 16 characters at most ("2.5 days", "about 90%",
  "4 times"). Use `null` when no honest single number exists.
- `core`: how firm it is that the change is happening.
  `harm`: how firm it is that the change does harm further along.
  These are often different; do not round `harm` up.
- `cascade.first / second / third`: the first consequence, what follows from
  that, and what may follow further on. Give each its own level. The third is
  often `modelled`, `plausible` or `speculative`, and should say so.
- `claims`: three to six separate statements a sceptic would check, each with
  its level and references. Include at least one that cuts against the
  popular story where the notes found one.
- `evidenceEnds`: plainly, the point past which nobody has measured.
- `weakFit`: where calling this case "out of rhythm" is wrong or loose.
- `berlin`: whether a person in Berlin or Brandenburg could see or measure it,
  and where.
- `distant`: up to three documented ties to far-off places, each with a level.
  Leave the list empty when there are none. Never add one because two things
  happened at the same time.
- `datasets`: one to four open records. `api` is the address of the
  provider's own page describing its programming interface, and `null` unless
  that page was opened.
- `lead`: one pointer towards action and who could act (1 household, 2
  community or school, 3 artist or research group, 4 local authority, 5
  national government or major industry, 6 international). It is a pointer,
  not a recommendation; interventions are assessed later.
- `perceptible`: what an installation could show that normally stays unseen.

## Levels

`observed` measured directly, more than once · `causal` mechanism shown ·
`correlation` moves together, cause not shown · `modelled` from a simulation ·
`plausible` makes sense, untested · `speculative` a scenario.

A claim marked `observed`, `causal` or `correlation` must carry at least one
reference.

## References

- Only works that are in the notes. Never add one from memory.
- `key` is first author and year in lower case, `both2006`; add a letter if two
  collide.
- `doi` bare (`10.1038/nature04539`) or `null`. `url` always.
- `verified` is `true` only if the notes say the link was opened.

## How to write

- Plain words and full sentences, British spelling, for a reader who is not a
  scientist. Say "warmer springs", not "elevated vernal temperatures".
- No jargon without a few words of explanation. No abbreviations a visitor
  would not know (write "the Atlantic overturning circulation", then AMOC).
- Numbers with their units and, in the text, whose number it is when that
  matters.
- No emoji. No exclamation marks. No sales language.
- Do not write laboratory methods, growing instructions or operating settings
  for microbial systems; report published findings only.
