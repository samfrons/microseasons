# Seasonal timing and species interactions on land (phenology): ecological dissonances, as of December 2026

Scope: land only. Oceans, ice/fire/Earth-system feedbacks, water/soil/nutrients and human-made pressures (light, heat islands, air, airports, fragmentation) belong to other researchers and are touched here only where a cascade crosses into them.

How to read these notes

- Nine dissonance records come first (headings A to F as requested), then the four key questions in the Takeaway / Cited Findings / Inferences / Gaps format, then the reference list with a verification status for every source.
- Confidence labels are used exactly as asked: OBSERVED / ESTABLISHED CAUSAL / CORRELATION / MODELLED / PLAUSIBLE-UNVERIFIED / SPECULATIVE.
- Verification codes in the reference list: **A** = DOI record opened at Crossref and the abstract read (OpenAlex or PubMed copy); **F** = full text or the provider's own page opened; **M** = DOI record opened at Crossref but no abstract was available, so no number is taken from that paper unless a second opened source is named; **S** = seen only in a search-result summary, NOT VERIFIED.
- "Own calculation" marks two small analyses made for these notes from open data (German weather service phenology files; the Kyoto cherry series). They are not peer reviewed and are described in the reference list.
- No number is given from memory. Where I remembered a figure but could not open a source for it, it is left out and the gap is named.

---

## Dissonance records

### Shared datasets (referred to from heading E of each record)

| Dataset | What it measures | Coverage and history | Resolution / update | Access, and what was confirmed |
| --- | --- | --- | --- | --- |
| PEP725 (Pan European Phenology database) | Dates of plant growth stages (leaf-out, flowering, fruit ripening, leaf colouring) by volunteer observers | Europe; 32 partner services; records from 1868 to present; almost 12 million records, 265 plant species and cultivars, 46 growth stages ([Templ 2018][templ2018]) | Station and year; partners supply data "on a regular basis" (no fixed schedule stated) | Site states "open, unrestricted data access for science, research and education" and shows a login ([pep725.eu][pep725]). Registration terms not confirmed (page returned 404). No API found on the pages opened. |
| DWD phenology network (Germany) | Onset dates of plant phases for wild plants, fruit, vines, crops, farm work | About 1,100 yearly observers, up to 168 phases, back to 1951 and at some sites into the 19th century; 317 rapid reporters, 83 phases, since 1992 ([DWD 2023][dwdtdt]). Overview paper: [Kaspar 2014][kaspar2014] | Station (observer within about 5 km), day; "historical" files reissued by year (2018, 2019, 2023, 2024 versions seen) plus "recent" files | Open file server, no login: [opendata.dwd.de phenology][dwdopen]. Folders `annual_reporters` (crops, farming, fruit, vine, wild) and `immediate_reporters` confirmed. Plain files, no API. Station list includes Berlin-Dahlem (id 12132), 17 other Berlin stations and Geisenheim-Marienthal (id 9872) ([station list][dwdstations]). |
| Geisenheim and Berlin-Dahlem long records | Single-site long series inside the DWD network | Geisenheim temperature series 1896 to 2022 and a blackthorn flowering series are described by DWD ([DWD 2023][dwdtdt]); Berlin-Dahlem is a DWD station and the home of Humboldt University's agro-meteorology group | Site, year | Through the DWD open files. The International Phenological Gardens page at Humboldt University returned 404; founding year 1957 and coordination by Humboldt University were seen only in a search summary (S, NOT VERIFIED). |
| USA-NPN (Nature's Notebook) | Plant and animal phenophase status and intensity; modelled spring-index maps | United States; observational data 2009 to present ([USGS documentation, S][usgsnpn]); 47.9 million records shown on the data page in December 2026 | Site, day; continuous | Data page lists "Download Observed Data" and "Access API Code & Tools" ([usanpn.org/data][usanpn]). The API is named on the provider's page; its endpoints were not opened. |
| GBIF | Dated species occurrence records (museum, survey, citizen science) | Global | Point, day (uneven effort) | Public API confirmed: base `https://api.gbif.org/`, "Most use of the GBIF API does not require authentication" ([GBIF docs][gbifapi]). Used for phenology in Germany by [Freimuth 2022][freimuth2022]. |
| iNaturalist | Dated, photographed observations; optional phenology annotations | Global, dense in cities | Point, day; continuous | A page titled "iNaturalist API" exists at [api.inaturalist.org/v1/docs][inatapi]; its content could not be read, so limits and endpoints are NOT VERIFIED. |
| eBird | Bird checklists with effort | Global | Point, day; continuous | A page titled "eBird API 2.0" exists ([Postman docs][ebirdapi]); content not readable; the data-products page blocked automated reading. NOT VERIFIED beyond the title. |
| MODIS MCD12Q2 v6.1 | Land-surface phenology (green-up, peak, senescence, dormancy dates from the EVI2 greenness index, up to two cycles a year) | Global, 2001 onward | 500 m, yearly | NASA catalogue record opened ([CMR][cmrmodis]). |
| VIIRS VNP22Q2 v002 | Same kind of product from the VIIRS sensor | Global, 2013 onward | 500 m, yearly | NASA catalogue record opened; it states delivery of Suomi NPP VIIRS science products "ceased on November 2, 2026" ([CMR][cmrviirs]). Whether a successor-satellite product continues was not checked. |
| Copernicus HR-VPP (Sentinel-2) | Start, end and length of season, productivity, from the Plant Phenology Index | Europe (EEA39), from 1 January 2017 | 10 m; yearly parameters and 10-day trajectories | Copernicus product page returned HTTP 503 twice; details here are from search summaries of Copernicus, EEA and WEkEO pages (S, NOT VERIFIED directly). Calibration paper: [Tian 2021][tian2021]. Distribution is described as through WEkEO. |
| PhenoCam | Half-hourly camera images of vegetation; greenness time series | Over 700 sites (738 in dataset V3), mostly North America, since 2008; over 60 million images | Site, sub-daily, near real time ([Seyednasrollah 2019][seyed2019]) | Provider page opened ([phenocam.nau.edu][phenocam]); REST API root confirmed with endpoints `cameras`, `roilists`, `dailycounts`, `middayimages` ([API][phenocamapi]). |
| Nature's Calendar (UK, Woodland Trust) | Volunteer records of first leaf, flower, arrival, fruit | UK; described on its site as contributing to "the UK's largest phenology database" | Point, day | Site opened ([Nature's Calendar][naturescal]); how researchers obtain data, licence and any API were not stated on the page opened. The historical UK series analysed by [Büntgen 2022][buntgen2022] runs 1753 to 2019. |
| Japan Meteorological Agency phenology | Cherry flowering and full bloom, plum, hydrangea, ginkgo and maple colour and fall; formerly many animals | Japan; since 1953; over 100 events on 34 plant and 23 animal species at 105 stations before the cut announced in November 2020 to 6 plant stages at 9 sites ([Primack lab note on Doi 2021][primackblog]; [Doi 2021][doi2021]) | Station, day; updated three times daily in season | JMA page opened: past cherry dates, long-term tables (PDF) and a CSV download are listed ([JMA][jmasakura]). No API mentioned. |
| Kyoto cherry full-flowering series | Day of year of full flowering of mountain cherry (*Prunus jamasakura*) | Kyoto, 812 CE to 2026, 838 years with a date ([Aono and Kazui 2008][aono2008]; continued by Aono and Katata) | One date a year | CSV copy with source notes opened at Our World in Data, updated 16 April 2026 ([OWID][owidkyoto]). |

---

### 1. Spring that starts by warmth against clocks that do not move (day length and winter chilling)

**A. Original relationship.** Temperate woody plants time leaf-out and flowering with three signals: accumulated winter cold (chilling) releases dormancy, accumulated spring warmth (forcing, or temperature sums) drives bud growth, and day length acts in some species as a brake against starting too early. In a 36-species chamber experiment longer chilling advanced budburst in almost all species and its effect "greatly exceed[ed]" that of day length; day length mattered only in plants that had not been fully chilled ([Laube 2014][laube2014]). Across 173 woody species only 35% used spring day length as a leaf-out signal, and those came from lower latitudes ([Zohner 2016][zohner2016]). The contrary view, that day length governs most temperate trees, is argued by [Körner and Basler 2010][korner2010]. Natural year-to-year variation is large: UK first flowering shows 66 days between the earliest and latest annual means over 1753 to 2019 ([Büntgen 2022][buntgen2022]); Kyoto full flowering ranged over 38 days before 1850 (own calculation, [OWID][owidkyoto]). Fruit and nut trees add a human layer: orchards need a minimum of winter chill each year to flower evenly and crop ([Luedeling 2011][luedeling2011]).

**B. The dissonance.** Warmth arrives earlier; day length never changes; chilling shrinks. Measured change:
- Europe, 1971 to 2000: 78% of leafing, flowering and fruiting records advanced (30% significantly), mean advance of spring and summer 2.5 days per decade, 2.5 days per °C ([Menzel 2006][menzel2006]). For 1951 to 2018 about 90% of wild-plant spring and summer trends were negative and about 60% significant, with the largest advances in 1978 to 2007 ([Menzel 2020][menzel2020]).
- IPCC AR6: plants advanced on average 5.5 days per decade in China, 3.0 to 4.2 in Europe and 0.9 in North America; the fast advance of the 1990s "slowed down in the 2000s, and stalled or even reversed in some regions" ([IPCC AR6 WGII ch. 2][ipcc2]).
- The response per degree is weakening: across seven European tree species at 1,245 sites the advance fell 40%, from 4.0 ± 1.8 days per °C (1980 to 1994) to 2.3 ± 1.6 days per °C (1999 to 2013), "likely to be partly attributable to reduced chilling", with day-length limitation named as a possible second cause ([Fu 2015][fu2015]). Independent of chilling, short days in early springs raise the heat needed for leaf-out across 2,377 European sites ([Fu 2019][fu2019]).
- Germany: hazel flowering moved from 3 March (1961 to 1990) to 14 February (1991 to 2020); the phenological winter shrank from 120 to 101 days ([DWD 2023][dwdtdt]). Flowering of the indicator plants is "about 12 to 22 days earlier" in 2025 than in 1960 ([UBA 2026][uba]).
- Berlin (own calculation from DWD open files, 18 Berlin stations pooled, 1961 to 1990 against 1991 to 2020): hazel flowering 2 March to 18 February (12.5 days earlier); forsythia 8 April to 26 March (12.3 days); pedunculate oak leaf unfolding 6 May to 24 April (11.3 days); elder flowering 2 June to 26 May (7.2 days). Linear trends 1951 to 2023: hazel 3.8, forsythia 3.0, oak leaf-out 2.3, elder 1.5 days earlier per decade ([DWD open data][dwdopen]).
- Mountains: the delay of leaf-out with height in the Alps fell from 34 days per 1,000 m in 1960 to 22 days per 1,000 m in 2016, more so after warm winters ([Vitasse 2017][vitasse2017]).
- Winter chill for orchards: projected "safe winter chill" falls by up to 40 Chill Portions in warm growing regions under the highest emissions, while most temperate regions stay "relatively unchanged" and cold regions may gain ([Luedeling 2011][luedeling2011]). California: the area with safe chill for many tree crops is projected to shrink 50 to 75% by mid-century ([Luedeling 2009 California][luedeling2009ca]). Germany: 125 to 150 Chill Portions, "no significant temporal trends" for the country as a whole; the authors expect winter heat, not chill loss, to be the problem ([Luedeling 2009 Germany][luedeling2009de]). Western European apple: blooming advanced 10 days in northern continental and 6 to 7 days in western oceanic regions, with trends to later dormancy release in places ([Legave 2013][legave2013]).

Character: continuous and cumulative, expressed once a year; episodic in very warm winters. Scale: continental, with strong local and species differences.

**C. Cascades.** Immediate: species that respond only to warmth pull ahead of species held back by day length or unmet chilling, so the order of leaf-out and flowering within one wood or street changes. Secondary: earlier leaves raise frost exposure (record 4), lengthen the season (record 5), move the caterpillar peak (record 3) and move flowers relative to bees (record 2). Earlier greening also draws down spring soil water and carries a deficit into summer ([Lian 2020][lian2020]; this cascade belongs to the water cluster). Tertiary, for people: orchards in warm regions lose reliable flowering; the pollen season starts earlier (record 6). Amplifiers: winter warming at height; cities (UK first flowering is 5 days earlier in urban than rural settings, [Büntgen 2022][buntgen2022]). Dampers: day-length braking ([Fu 2019][fu2019]); unmet chilling itself slows the advance. Threshold: chill falling below a cultivar's need. Counterintuitive: warmer winters can delay spring. On the Tibetan Plateau spring green-up advanced and then retreated from the mid-1990s despite continued warming ([Yu 2010][yu2010]); a published reply attributes the delay to other factors ([Chen 2011][chen2011], title only, M). Warming experiments under-predict observed advances 8.5-fold for flowering and 4.0-fold for leafing ([Wolkovich 2012][wolkovich2012]).

**D. Confidence.**
- Spring plant phases have advanced across Europe and Germany: OBSERVED (AR6: "robust evidence, high agreement").
- The advance is caused by winter and spring warming: ESTABLISHED CAUSAL at the level of formal attribution ([Menzel 2020][menzel2020]) and chamber experiments ([Laube 2014][laube2014]).
- Declining sensitivity per degree since 1980: OBSERVED; its cause (chilling loss against day length) is CORRELATION plus MODELLED, and openly debated ([Fu 2015][fu2015] against [Zohner 2016][zohner2016] and [Körner and Basler 2010][korner2010]).
- Chill loss already harming yields in Germany: not shown; the one German analysis found no national trend ([Luedeling 2009 Germany][luedeling2009de]). Future chill shortfalls in warm regions: MODELLED.
- Berlin figures: OBSERVED data, own unreviewed calculation; station set changes over time and nothing was homogenised.
- Where evidence stops: no source opened shows that the changed order of leaf-out among tree species has altered forest composition. PLAUSIBLE-UNVERIFIED.

**E. Where it can be observed.** PEP725 and DWD files (ground dates); HR-VPP at 10 m for Berlin streets and parks from 2017; MODIS from 2001 for the long satellite view; PhenoCam for daily pictures; the Geisenheim and Berlin-Dahlem stations for single-site long series. See the shared table.

**F.** (i) Intervention leads: cultivar and rootstock choice for lower chill need and later flowering (orchard, research group, national breeding programmes); keep the volunteer observer network staffed (national, community). (ii) Invisible made perceptible: the three clocks inside one bud (cold counted, warmth counted, day length fixed) and the day each one is satisfied, shown for a Berlin oak or hazel against the same day 60 years ago.

---

### 2. Flowers and their pollinators

**A. Original relationship.** Early flowers (spring ephemerals, willows, fruit trees) and early insects (overwintered bumblebee queens, solitary mason and mining bees, hoverflies) both start on temperature or snowmelt, but not on the same thermometer: flowering of the spring ephemeral *Corydalis ambigua* follows accumulated surface warmth after snowmelt, while bumblebee queens emerge when soil reaches 6 °C ([Kudo and Cooper 2019][kudo2019]). Similar cues usually keep them together; a review finds co-occurring plants and pollinators "tend to respond similarly to environmental cues" ([Forrest 2015][forrest2015]).

**B. The dissonance.** Shifts are real but often parallel.
- North-eastern North America: 10 wild bee species advanced by 10.4 ± 1.3 days over about 130 years, mostly since 1970, at rates "not distinguishable" from their host plants ([Bartomeus 2011][bartomeus2011]).
- Europe: mean flight date of over 2,000 pollinator species is 6 days earlier over 60 years and flight periods are 2 days shorter, reducing overlap among pollinators within assemblages except in the far north-east ([Duchenne 2020][duchenne2020]).
- Germany (GBIF records since the 1980s): plants advanced strongly, pollinator groups differently; "plant-pollinator interactions become more synchronized", because plants that used to lag behind the insects caught up; the authors warn the trend could overshoot ([Freimuth 2022][freimuth2022]).
- Mismatch cases: in northern Japan, flowering ran ahead of queen emergence in early-snowmelt years and seed set fell, over 10 to 14 and then 19 years of monitoring plus a snow-removal experiment ([Kudo and Ida 2013][kudo2013]; [Kudo and Cooper 2019][kudo2019]). In Colorado, pollination limitation of an early lily "appears to be increasing" ([Thomson 2010][thomson2010]), and community flowering moved earlier between 1974 and 2007 while bumblebee timing "generally did not change" ([Pyke 2016][pyke2016]).
- Central European field gradient: per 0.1 °C of site warmth the red-listed pasqueflower flowered 1.3 days earlier while male *Osmia cornuta* emerged 0.4 days earlier and females of two *Osmia* species did not shift ([Kehrberger and Holzschuh 2019][kehrberger2019]).

Character: seasonal, episodic (worst in years of early snowmelt followed by slow soil warming). Scale: local populations; evidence concentrated in a few systems.

**C. Cascades.** Immediate: flowers open with no visitors, or bees emerge with no flowers. In flight cages a 6-day gap with bees first "caused severe fitness losses" in three *Osmia* species; a 3-day gap had species-specific costs, and losses were higher in warm springs ([Schenk 2018][schenk2018]). Secondary: lower seed set in early flowers ([Kudo and Ida 2013][kudo2013]); fewer female offspring in bees ([Schenk 2018][schenk2018]). Tertiary: thinner seasonal cover of pollination when flight periods shorten and overlap less ([Duchenne 2020][duchenne2020]); effect on crop yields not shown in the sources opened. Dampers: generalist diets, long flowering periods, many partner species; network reviews judge the overall structure "probably ... robust" ([Hegland 2009][hegland2009]). Amplifiers: specialists (the pollen specialist *Osmia brevicornis* lost brood cells after 3 days, [Schenk 2018][schenk2018]); snowmelt-driven systems. Counterintuitive: warming has so far brought German plants and pollinators closer together ([Freimuth 2022][freimuth2022]).

**D. Confidence.**
- Both sides have shifted earlier: OBSERVED.
- Mismatch lowers seed set in *Corydalis*: ESTABLISHED CAUSAL (long monitoring plus snow-removal and pollination experiments, one system).
- A few days without flowers lower bee fitness: ESTABLISHED CAUSAL in cages; frequency of such gaps in the wild is not measured. PLAUSIBLE-UNVERIFIED for wild populations.
- Mismatch drives pollinator or plant population declines: no source opened shows it. [Forrest 2015][forrest2015]: effects on vital rates shown "only in a few cases", work on pollinator populations "so far lacking". [Renner and Zohner 2018][renner2018]: "limited evidence of phenological mismatch in mutualistic interactions".
- Reduced overlap lowering pollination service: MODELLED / inferred from flight-date data, not measured as service.
- Weakness for the project: for common generalist bees and garden flowers in Berlin, "out of step" is not supported; the German record so far shows convergence.

**E. Where it can be observed.** GBIF and iNaturalist dated records (the method of [Freimuth 2022][freimuth2022]); DWD flowering dates for willow, fruit trees, coltsfoot; no German long-term series of bee emergence dates was found.

**F.** (i) Intervention leads: plant for an unbroken flowering sequence from February to October, with early willows and bulbs (household, community, local authority). (ii) Invisible made perceptible: the gap, in days, between the first open flower and the first bee on it, for one plant across years.

---

### 3. Birds that breed to a food peak which has moved (oak, winter moth, tits, pied flycatcher; long-distance against short-distance migrants)

**A. Original relationship.** Oak buds burst; winter moth eggs hatch on the young leaves; caterpillars give forests "a short spring food peak" ([Both 2009][both2009]); great tits, blue tits and pied flycatchers need that peak when nestling demand is highest ([Burgess 2018][burgess2018]). Tits are resident and their breeding date follows spring temperature more strongly than the flycatcher's does ([Samplonius and Both 2019][samplonius2019]); an aviary experiment found that leafing branches and caterpillars themselves do not advance laying ([Schaper 2011][schaper2011]). Pied flycatchers are long-distance migrants whose spring migration "relies on endogenous rhythms that are not affected by climate change", so they leave with no information about the European spring ([Both and Visser 2001][both2001]). Oak and winter moth are "a system with strong selection on synchronization" ([Visser and Holleman 2001][visser2001]). How much the food peak date varied from year to year before warming: no figure was found in the sources opened.

**B. The dissonance.**
- Netherlands: great tit laying date did not advance over 23 years while selection for early laying intensified ([Visser 1998][visser1998]); oak and winter moth lost synchrony in warm springs ([Visser and Holleman 2001][visser2001]); pied flycatchers advanced laying over 20 years but not enough, because arrival had not advanced ([Both and Visser 2001][both2001]).
- Britain: the Wytham great tits tracked the change "very closely" by individual adjustment over 47 years ([Charmantier 2008][charmantier2008]). Across the UK, asynchrony between the caterpillar peak and nestling demand of blue tits, great tits and pied flycatchers grows in warm springs, with no north-south difference ([Burgess 2018][burgess2018]).
- Across groups (UK, 10,003 series): secondary consumers are consistently less sensitive to climate than the levels below; under mid-century climate projections primary consumers are estimated 6.2 days earlier against 2.5 to 2.9 days for other levels ([Thackeray 2016][thackeray2016]). Animals overall: 2.88 days per decade earlier since 1950 across 1,011 series, figures from the preprint of [Cohen 2018][cohen2018] ([preprint][cohenpre]).
- Synchrony itself, 54 species pairs in 27 studies: relative timing changed by 6.1 days per decade (95% interval 5.2 to 7.0) since the early 1980s, against 0.97 before, but with "no consistency in the direction of shifts" (net −0.50, interval −2.1 to 1.1) ([Kharouba 2018][kharouba2018], full text at [PMC][kharoubapmc]). AR6 reads this as: the prediction that asynchronies are generally increasing "is not supported" ([IPCC AR6 WGII ch. 2][ipcc2], Table 2.2 text as extracted from the PDF).
- Migrants: 117 European species now arrive at a later stage of spring warmth ("thermal delay"), most strongly those wintering south of the Sahara ([Saino 2011][saino2011]). In North America the interval between green-up and arrival grew by over half a day per year across 48 species; 9 did not keep pace ([Mayor 2017][mayor2017]).

Character: seasonal, cumulative; continental, with site differences of weeks.

**C. Cascades.** Immediate: fewer fledglings and second broods in mismatched years ([Reed, Jenouvrier and Visser 2013][reed2013jae]). Secondary, population: in nine Dutch pied flycatcher populations numbers fell "by about 90% over the past two decades" where the food peak was early, with at most a weak decline where it was late ([Both 2006][both2006]); Dutch long-distance migrants declined in forests (short food peak) but not in marshes, 1984 to 2004 ([Both 2009][both2009]); European species that did not advance migration declined in 1990 to 2000 ([Møller 2008][moller2008]); species with greater thermal delay declined more ([Saino 2011][saino2011]). Tertiary and counterintuitive: when flycatcher arrival coincides with peak tit laying, great tits kill flycatchers in nest boxes, up to 8.9% of males in some years, with no population effect detected ([Samplonius and Both 2019][samplonius2019]).

Travel along flyways: in 2011 several trans-Saharan songbirds arrived in north-west Europe among the latest dates since 1950; tracked red-backed shrikes and thrush nightingales had prolonged a stopover in the drought-struck Horn of Africa ([Tøttrup 2012][tottrup2012]). For six trans-Saharan species, weather on wintering and stopover grounds explains about 80% of year-to-year variation in spring passage over 55 years, and better winds over the Maghreb and Mediterranean allowed stronger advances than temperature alone ([Haest 2020][haest2020]). Italian barn swallows arrive and breed earlier, and raise more second broods, after winters with greener African quarters ([Saino 2003][saino2003]). British migrants wintering in the humid zone of Africa decline more than arid-zone winterers ([Ockendon 2012][ockendon2012]). Arctic-breeding barnacle geese speed up a 3,000 km migration yet still lay late and lose offspring ([Lameris 2018][lameris2018]).

Dampers: density dependence (fewer fledglings, less competition) kept great tit population growth uncoupled from mismatch across almost four decades ([Reed 2013][reed2013sci]); second broods; diet switching; evolution, since the flycatcher's internal clock advanced 9 days in 21 years while a wild population laid 11 days earlier ([Helm 2019][helm2019]), and winter moth egg hatch changed genetically toward oak bud burst ([van Asch 2013][vanasch2013], finding seen in search summary only, S). Threshold: none shown.

**D. Confidence.**
- Unequal shifts between birds and their food peak: OBSERVED in a handful of long studies (Netherlands, UK).
- Mismatch lowers individual breeding success: ESTABLISHED CAUSAL at individual level in the Dutch great tit study (within-year and across-year effects separated).
- Mismatch caused the Dutch flycatcher declines: CORRELATION across nine populations, with a plausible mechanism; the strongest population-level case there is.
- Mismatch drives population trends generally: contested. Against: [Reed 2013][reed2013sci] (no effect on growth); [Franks 2018][franks2018] (British songbirds: productivity "only marginally reduced" in warm springs; population change "cannot be directly attributed" to asynchrony); [Burgess 2018][burgess2018] ("mismatch alone is thus unlikely to explain spatial variation in population trends"); [Samplonius 2021][samplonius2021] (of 109 papers on 129 taxa, all five criteria needed to show a growing risk were assessed for only two taxa); [Kharouba and Wolkovich 2023][kharouba2023] ("we did not find general support for the hypothesis" across terrestrial antagonistic interactions); [Halupka 2023][halupka2023] (201 populations of 104 species: declines in bird numbers "are driven only to a small degree by changes in the production of young"). The match-mismatch idea comes from fisheries ([Cushing 1990][cushing1990], M) and its transfer to land is what these papers question; see also [Kharouba and Wolkovich 2020][kharouba2020] (M) and the framework of [Visser and Gienapp 2019][visser2019].
- African weather delaying European arrival: OBSERVED by tracking for one event (2011); CORRELATION for the multi-decade series; no step in the chain from Sahel rainfall to population size was found measured end to end.
- Evidence base is nearly all from Europe and North America ([Samplonius 2021][samplonius2021]).

**E. Where it can be observed.** eBird and GBIF for arrival dates; DWD oak leaf-unfolding dates as the base of the chain (Berlin: 6 May to 24 April, own calculation); MODIS and HR-VPP green-up; caterpillar peaks have no open network (measured by frass traps in single studies). The 55-year German passage series used by [Haest 2020][haest2020] is not named or linked in the abstract.

**F.** (i) Intervention leads: protect stopover and wintering habitat along the flyway (international); keep old oak stands with long, varied leafing (local authority, forestry); nest-box schemes that record laying dates (community, research group). (ii) Invisible made perceptible: the short caterpillar peak that nobody sees, set against the day a bird that left Africa on its internal clock reaches a Berlin wood.

---

### 4. False spring: early growth caught by ordinary late frost

**A. Original relationship.** Leaf-out and flowering are timed so that the last hard frost has usually passed. Trees in regions where late frost was historically common leaf out cautiously; European and East Asian trees are "opportunistic", reacting fast to warm air ([Zohner 2020][zohner2020]). Day-length braking in early springs protects against precocious leaf-out ([Fu 2019][fu2019]).

**B. The dissonance.** Both the start of growth and the last frost are moving earlier; risk depends on which moves faster.
- Late-spring frost risk 1959 to 2017 "decreased in North America but increased in Europe and Asia"; about 35% of European and 26% of Asian temperate forest area, against about 10% of North American, are estimated to face increasing late-frost damage ([Zohner 2020][zohner2020]).
- Europe, 27 tree species, 5,565 sites: trends diverge by species and place; species most responsive to warming and maritime and coastal areas show increasing risk ([Ma 2019][ma2019]).
- Switzerland: exposure increased at higher elevations over four decades ([Vitasse 2018][vitasse2018], title, M). For lowland Switzerland and Germany the risk was reported as unchanged over about 150 years, with April 2017 an outlier ([Vitasse and Rebetez 2018][vitasse2018b]; finding seen in search summary only, S).
- April 2017: after a very warm March, German apple flowering averaged 20 April, seven days earlier than the 1992 to 2016 mean, and cherry 6 April, twelve days earlier; frosts below −5 °C followed on 17 to 24 April; losses about €3.3 billion across Europe, about €600 million insured, Italy and France about €1 billion each ([Munich Re 2018][munichre]).
- April 2021, central France: without human-caused warming such April temperatures would have been 1.2 °C lower still, but earlier bud burst exposes leaves to more winter-like nights, "an effect that overcompensates"; frosts after the start of growth are now 2 °C colder than in pre-industrial conditions in observations, and the event became 50% more likely (10 to 110%). Models under-estimate the observed trend, "a fact that yet remains to be explained" ([Vautard 2023][vautard2023]).
- North America precedent: the 2007 eastern US freeze ([Gu 2008][gu2008]).

Character: episodic, on a cumulative trend. Scale: continental weather pattern, damage decided by slope, cold-air pooling and cultivar.

**C. Cascades.** Immediate: killed blossom and young leaves. Secondary: lost fruit and wine harvests; trees spend reserves on a second flush. Tertiary: farm income and insurance; in the 2017 event four-fifths of the loss was uninsured ([Munich Re 2018][munichre]). Effects on insects and birds feeding on frosted foliage were not found measured. Amplifiers: warm March followed by a northerly outbreak; responsive early species; coasts. Dampers: late cultivars, frost protection, day-length braking. Counterintuitive: a warmer climate with fewer frost days can carry more frost damage; and in some places risk falls (Luxembourg's Moselle vineyards are projected 40% fewer frost years in 2021 to 2050 than 1961 to 1990, as reported in [Munich Re 2018][munichre]).

**D. Confidence.**
- 2017 and 2021 damage: OBSERVED.
- Human influence made the 2021 French event more likely: ESTABLISHED CAUSAL in the sense of a formal attribution study, with a stated model-observation gap.
- Europe-wide increase in risk: OBSERVED in reanalysis-based indices ([Zohner 2020][zohner2020]) but not uniform ([Ma 2019][ma2019]) and reported absent in a long lowland Swiss-German analysis (S). Treat "late frost is getting worse everywhere" as unsupported.
- Future damage share of forests: MODELLED.
- Germany or Berlin trend in frost-after-bud-burst days: not found. Gap.

**E. Where it can be observed.** DWD fruit flowering dates joined with DWD station minimum temperatures (both on the open server); PEP725; HR-VPP and MODIS show the browning and re-greening after an event; PhenoCam where a camera exists.

**F.** (i) Intervention leads: later-flowering cultivars, site choice above cold-air pools, frost insurance and warning services (orchard, regional authority, national). (ii) Invisible made perceptible: the number of days between a tree's first open leaf and the last frost of that year, a margin that has always existed and is now sometimes negative.

---

### 5. Autumn: the season that was expected to keep lengthening

**A. Original relationship.** Autumn leaf fall "can be more influenced by photoperiod and less by temperature than spring leaf-out" ([IPCC AR6 WGII ch. 2][ipcc2]); drought and the tree's own carbon balance are further modifiers ([Zani 2020][zani2020]; [Lu and Keenan 2022][lu2022]). Autumn timing varies less with temperature than spring: Europe-wide, leaf colouring is delayed by about 1.0 day per °C against a 2.5 days per °C spring advance ([Menzel 2006][menzel2006]). Autumn is under-studied ([Gallinat 2015][gallinat2015]).

**B. The dissonance.** Spring moves a lot; autumn moves little and not always later.
- Europe 1951 to 2018: autumn leaf colouring delayed in 57% of series, mean 0.36 days per decade; growing season longer in 84% of cases, mean 0.26 days per year ([IPCC AR6 WGII ch. 2][ipcc2] summarising [Menzel 2020][menzel2020]). China 2.6 and USA about 3 days per decade later (medium evidence) ([IPCC AR6 WGII ch. 2][ipcc2]).
- Germany: growing season longer by more than 26 days in trend since 1961, a record of about 248 days in 2024; oak leaf fall more than 7 days later ([UBA 2026][uba]).
- Germany and Berlin, own calculation from DWD files: pedunculate oak leaf colouring 15 October to 18 October nationally (+2.6 days, 1961 to 1990 against 1991 to 2020) and 14 October to 15 October in Berlin (+0.5 days), while oak leaf unfolding moved 9.1 days (Germany) and 11.3 days (Berlin) earlier ([DWD open data][dwdopen]).
- The limit: experiments and long records indicate that more productive springs and summers bring senescence forward; including this reversed projections from a 2 to 3 week delay by 2100 to an advance of 3 to 6 days ([Zani 2020][zani2020]). Refined: warming before the summer solstice advances senescence onset by 1.9 ± 0.1 days per °C across 84% of northern forest area, warming after it slows senescence by 2.6 ± 0.1 days per °C ([Zohner 2023][zohner2023]).

Character: continuous, cumulative; hemispheric with strong species differences.

**C. Cascades.** Immediate: longer leaf season, mostly gained in spring. Secondary: more spring carbon uptake but more autumn respiration; atmospheric records show an earlier autumn build-up of CO2, and in autumn warming "the increase in respiration is greater" than in photosynthesis ([Piao 2008][piao2008]). Lagged: warm springs are followed by lower summer or autumn productivity over about 15% of northern land and higher over about 5%, while models predict the opposite balance ([Buermann 2018][buermann2018]). Tertiary: timing of leaf litter for soil animals, fruit for migrants, diapause and hibernation cues ([Gallinat 2015][gallinat2015], review; little is measured). Dampers: sink limitation ends the season early; day length. Counterintuitive: an early spring can end the year early.

**D. Confidence.**
- Small mean delay of leaf colouring in Europe; Berlin oak colouring essentially unchanged: OBSERVED.
- Longer growing season in Germany: OBSERVED.
- Productive early season causes earlier senescence: ESTABLISHED CAUSAL in the authors' chamber experiments, but disputed at ecosystem scale: free-air CO2 experiments mostly show unchanged or delayed leaf fall ([Norby 2021][norby2021]), and 40 flux-tower sites show "no significant negative relationship" between season photosynthesis and senescence ([Lu and Keenan 2022][lu2022]). Treat as a live debate.
- Projections of season length to 2100: MODELLED, and the sign differs between models.
- Carbon consequences: CORRELATION and MODELLED ([Piao 2008][piao2008]; [Buermann 2018][buermann2018]). This crosses into the Earth-system cluster.
- Weakness for the project: autumn is the least "out of rhythm" season in the Berlin data; the story is asymmetry with spring, not autumn drift.

**E. Where it can be observed.** DWD leaf colouring and leaf fall (oak, beech, horse chestnut, birch); PEP725; MODIS and HR-VPP end-of-season; PhenoCam; JMA maple and ginkgo colour dates.

**F.** (i) Intervention leads: none direct; research groups can add autumn phases and street-tree records, which are thin (research group, community). (ii) Invisible made perceptible: the year as a band whose spring edge has moved about eleven days in Berlin while its autumn edge has barely moved.

---

### 6. Faster life cycles for pests, vectors and pollen (bark beetle generations, tick season, pollen season)

**A. Original relationship.** Insect and tick development runs on accumulated warmth; winter cold and short days close the season. The spruce bark beetle *Ips typographus* swarms in spring above a temperature threshold and completed one generation a year across 20th-century Sweden ([Jönsson 2009][jonsson2009]). The tick *Ixodes ricinus* "was rarely found during the colder months in the past" in Germany ([Probst 2023][probst2023]). Wind-pollinated trees release pollen when they flower; hazel and alder open the pollen year in early spring ([Menzel 2021][menzel2021]). Natural year-to-year variation for these three cycles: no figure was found in the sources opened.

**B. The dissonance.** The warm window widens, so cycles that were tied to one season fit in more often or for longer, while hosts and people keep their calendar.
- Bark beetle: modelled for southern Sweden, a second generation is started in 50% of years around mid-century and 63 to 81% by 2100 ([Jönsson 2009][jonsson2009]); in Switzerland more generations are predicted over the whole elevation range, most at low elevations, with spring swarming moving earlier most at high elevations ([Jakoby 2019][jakoby2019]). Central European state of knowledge: [Hlásny 2021][hlasny2021] (M). Germany lost 501,000 ha of canopy between January 2018 and April 2021 after drought with bark beetle as a cascading agent ([Thonfeld 2022][thonfeld2022]).
- Ticks: all three approaches of a 2020 to 2022 German study "showed a year-round activity" of *I. ricinus* and *Dermacentor reticulatus*; 32.4% of ticks taken from dogs and cats in winter 2020/21 were *I. ricinus* ([Probst 2023][probst2023]). A Berlin forest study of winter activity exists ([Dautel 2008][dautel2008], title only, M). Northward spread in Sweden from the early 1980s to 2008, to 66°N ([Jaenson 2012][jaenson2012]).
- Pollen: 17 northern-hemisphere stations with about 26 years each: 12 show rising pollen load and 11 a longer season, on average 0.9 days per year longer ([Ziska 2019][ziska2019]). North America 1990 to 2018: season +20 days, concentrations +21%, about half of the season trend attributed to human-caused warming ([Anderegg 2021][anderegg2021]). Bavaria 1987 to 2017: hazel and alder pollen seasons start up to 2 days per year earlier ([Menzel 2021][menzel2021]).

Character: cumulative with thresholds (one more generation is a step change); episodic outbreaks. Scale: regional.

**C. Cascades.** Beetle: more generations and earlier swarming meet drought-weakened spruce, then stand death, salvage logging and timber-price collapse; the drought link belongs to the water cluster. Ticks: longer contact season for people and pets; disease consequences are harder to pin down, since "the complex ecology and epidemiology ... make it difficult to implicate climate change as the main cause" of rising tick-borne disease ([Gray 2009][gray2009]), and "for much of Europe it is non-climatic factors that are becoming increasingly important" ([Medlock 2013][medlock2013]). Pollen: earlier and longer exposure for allergy sufferers. Travel between places: in Bavaria airborne pollen was observed a median 17 days before local flowering, and in 63% of cases the source was non-local, confirmed or partly confirmed by back-trajectories in most ([Menzel 2021][menzel2021]). Lags: tick nymph density in southern Germany follows beech seed crops two years earlier ([Brugger 2018][brugger2018]; see record 8). Dampers: host tree diversity, cold snaps, dry summers for ticks. Counterintuitive: across Europe pollen amounts rose "more pronounced in urban than semi-rural/rural areas" and "increased temperatures do not appear to be a major influencing factor"; the authors point to CO2 ([Ziello 2012][ziello2012]).

**D. Confidence.**
- Winter tick activity in Germany now: OBSERVED. That it has increased: weak, since older systematic winter sampling is sparse; the review says "probably due to warmer winters" ([Gray 2009][gray2009]). CORRELATION at best.
- More beetle generations with warming: MODELLED from well-tested temperature-development relations ([Baier 2007][baier2007], M); observed counts of generations per year for Germany were not found in an opened source.
- Canopy loss in Germany 2018 to 2021: OBSERVED; share due to an extra beetle generation: not separated from drought. PLAUSIBLE-UNVERIFIED.
- Longer pollen seasons: OBSERVED at most long-running stations; attribution ESTABLISHED CAUSAL for North America by formal detection and attribution; for Germany as a whole a significant national trend was reported absent in a federal summary (S, NOT VERIFIED).
- Weakness for the project: these are less "two partners drifting apart" than one partner speeding up. The dissonance is between a fixed human calendar (forest work, vaccination and allergy advice by month) and a moving biological one.

**E. Where it can be observed.** DWD flowering of hazel, alder, birch, grasses (start of pollen release); pollen counts are held by national pollen services and were not checked for open access; tick data are project-based, with no open national series found; forest canopy loss from Sentinel-2 at 10 m ([Thonfeld 2022][thonfeld2022]).

**F.** (i) Intervention leads: mixed forests in place of spruce monocultures and earlier removal of infested trees (forestry, national); lower-allergen street-tree choice and year-round tick advice (local authority, public health). (ii) Invisible made perceptible: a generation counter for the beetle under the bark, one, two, sometimes three, driven by the same warmth the visitor feels.

---

### 7. Mammals timed by day length against snow and green-up that are timed by temperature

**A. Original relationship.** In 21 vertebrate species some individuals moult from summer brown to winter white as camouflage against snow ([Mills 2018][mills2018]). In snowshoe hares the start dates of the moult stayed the same across three years of very different snowpack ([Mills 2013][mills2013]), which fits a day-length cue; the cue itself is not named in the abstracts read. Deer and caribou time births so that lactation meets the flush of young, protein-rich plants; roe deer births at one French site centre on 16 May ([Plard 2014][plard2014]); caribou migration to calving grounds is "cued by changes in day length" while plant growth there follows local temperature ([Post and Forchhammer 2008][post2008]).

**B. The dissonance.**
- Coat colour: snowshoe hares can change the speed of the spring moult but not the start dates; snow duration is projected to fall 29 to 35 days by mid-century, raising white-on-brown days four- to eightfold by 2100 without evolution ([Mills 2013][mills2013]). Scottish mountain hares show no shift since the 1950s, giving "35 additional days of mismatch between 1950 and 2016" ([Zimova 2020][zimova2020]). In Białowieża the share of the white weasel form falls with fewer snow days ([Atmeh 2018][atmeh2018]).
- Roe deer, north-east France, 1985 to 2011: plant flush (vineyard flowering) advanced 0.6 days per year, birth dates did not move, and the gap grew 0.54 days per year, to 36 days ([Plard 2014][plard2014]).
- Caribou, West Greenland: as spring warmed by more than 4 °C, caribou did not keep pace with the plant season ([Post and Forchhammer 2008][post2008]); plant emergence there tracks Arctic sea-ice decline ([Kerby and Post 2013][kerby2013]).

Character: seasonal, cumulative. Scale: population.

**C. Cascades.** Immediate: mismatched hares had weekly survival up to 7% lower ([Zimova 2016][zimova2016]); contrasting weasel models were detected more by predators ([Atmeh 2018][atmeh2018]); roe fawn early survival fell 40% for a one-month increase in mismatch and population growth fell from 1.23 to 1.06 ([Plard 2014][plard2014]); caribou offspring mortality rose and "offspring production has dropped fourfold" ([Post and Forchhammer 2008][post2008]). Secondary: predators of hares; forest regeneration where roe deer numbers change (not measured in these sources). Travel between places: sea ice to inland tundra plants to caribou calves, a statistical chain across hundreds of kilometres ([Kerby and Post 2013][kerby2013]). Dampers: mothers that breed on stored body reserves; evolution where brown and white winter forms coexist ([Mills 2018][mills2018]). Counterintuitive: in Yukon, white hares on snowless ground had 86.5% lower autumn mortality risk, because the winter coat saves 17 to 77 minutes of foraging a day in the cold ([Kennah 2023][kennah2023]); and in Alaska, despite thaw 7 to 12 days earlier and unchanged calving dates, there was "no evidence ... for a trophic mismatch" in caribou forage quality between 1977 and 2011 to 2013 ([Gustine 2017][gustine2017]).

**D. Confidence.**
- Fixed moult and birth dates against moving snow and green-up: OBSERVED.
- Camouflage mismatch lowers hare survival: ESTABLISHED CAUSAL at one site (radio-collared animals), contradicted at another ([Kennah 2023][kennah2023]). Population decline from it: MODELLED.
- Roe deer: mismatch lowers fawn survival and slows population growth: the best single demonstration in a European mammal; CORRELATION over 27 years at one enclosed site with individual-level data. One site only.
- Caribou in West Greenland: CORRELATION; not replicated in Alaska.
- Berlin relevance: roe deer are common around Berlin, but no German study of birth date against green-up was found. PLAUSIBLE-UNVERIFIED locally. No colour-changing mammal lives in the Berlin lowland.

**E. Where it can be observed.** iNaturalist and GBIF photographs dated and scored for coat colour (the approach of [Mills 2018][mills2018], which used 2,713 georeferenced samples); MODIS and HR-VPP green-up; snow cover products (other cluster).

**F.** (i) Intervention leads: protect zones where brown and white winter forms coexist (national, international); hunting plans that follow fawn survival (regional). (ii) Invisible made perceptible: a white animal on brown ground, and the count of such days per winter, 1950 against now.

---

### 8. Mast seeding: trees that used to seed together and rarely

**A. Original relationship.** European beech, oaks and spruce produce large seed crops in the same years over wide areas, with near-failures between. Synchrony improves wind pollination and starves, then swamps, seed eaters. The cue in beech is a cold summer followed by a warm one ([Bogdziewicz 2021][bogdziewicz2021]). Year-to-year variation is the point of the strategy. Central European patterns: [Nussbaumer 2016][nussbaumer2016] (M).

**B. The dissonance.** Warming makes the cue frequent, so trees seed more often, less together and with less contrast between years.
- England, 139 beech trees over 39 years: seed production rose but year-to-year variability and synchrony among trees fell; reproductive cues became five times as frequent and trees stopped responding to them ([Bogdziewicz 2020][bogdziewicz2020]; [Bogdziewicz 2021][bogdziewicz2021]).
- 50 long-term datasets across the range of European beech: variability of population-level seed production declined, most where June and July maximum temperatures rose fastest; crop failures and low seed years became rarer over four decades ([Foest 2024][foest2024]).
- Other masting species: "masting patterns are changing but the direction of that change varies" ([Hacket-Pain and Bogdziewicz 2021][hacketpain2021]).

Character: cumulative, expressed over decades. Scale: individual tree to continent.

**C. Cascades.** Immediate: less efficient pollination and more seed lost to predators; "the main beneficiaries of climate-driven increases in seed production are seed predators, not plants" ([Bogdziewicz 2020][bogdziewicz2020]). Secondary: viable seed production declined over 40 years despite rising raw seed counts, most in large trees ([Bogdziewicz 2023][bogdziewicz2023]); forest regeneration is at stake when mortality rises. Tertiary, with lags, and reaching people: in Germany human hantavirus (Puumala) infections correlate with bank vole numbers in the same year and beech seed crops the year before, across seven federal states, 2001 to 2012 ([Reil 2015][reil2015]); tick nymph density in southern Germany is forecast from beech seed two years earlier, with 93.4% of variance explained in a 9-year series ([Brugger 2018][brugger2018]); in Switzerland beech masting explains the autumn and spring nymph peaks at different lags over 15 years ([Bregnard 2021][bregnard2021]). Dampers: none identified; breakdown follows the rate of local warming, not how warm the site is, so cool sites are not safe ([Foest 2024][foest2024]). Counterintuitive: more seeds, fewer seedlings.

**D. Confidence.**
- Loss of variability and synchrony in beech seed crops: OBSERVED (one intensive site, then 50 datasets).
- Cause is summer warming: CORRELATION across sites with a demonstrated mechanism in the cue; strong but not experimental.
- Fitness loss to trees: OBSERVED at the English site.
- Mast years drive rodent, hantavirus and tick peaks: CORRELATION with consistent lags in Germany and Switzerland; short series (9 to 15 years).
- That masting breakdown has already changed rodent, tick or disease cycles: not shown in any source opened. PLAUSIBLE-UNVERIFIED. Fewer crop failures could mean steadier rodent numbers; nobody has measured it.
- Berlin and Brandenburg beech and oak seed series: not looked up. Gap.

**E. Where it can be observed.** Forest-service seed-crop surveys (the 50 datasets of [Foest 2024][foest2024]; open access to them not checked); DWD records fruit ripening for some forest trees but not crop size; disease notifications in Germany are public health data (not checked).

**F.** (i) Intervention leads: favour natural regeneration in good seed years and protect large seed trees (forestry, local authority); use seed-crop surveys for hantavirus and tick warnings one to two years ahead (public health, national). (ii) Invisible made perceptible: a wood's shared decision to seed or not, drawn as years in which every tree agrees and recent years in which they no longer do.

---

### 9. The calendars themselves: long cultural records and what a 72-season calendar now gets wrong

**A. Original relationship.** A seasonal calendar names an event for a fixed stretch of days and expects the event to return there. The Japanese 72 seasons (kō) came from China and "did not always suit Japan's climate"; the court astronomer Shibukawa Shunkai rewrote them in 1685 ([nippon.com][nipponko]). Each kō is a subdivision of the 24 solar periods, so its dates stay fixed in the modern calendar (background knowledge, not taken from an opened source). The same source gives "First cherry blossoms" 26 to 30 March, "Swallows return" 5 to 9 April, "Wild geese fly north" 10 to 14 April, "First frost" 23 to 27 October, "Maple leaves and ivy turn yellow" 2 to 6 November. Long records show how much the events themselves used to wander: Kyoto full flowering of mountain cherry averaged day 105.2 (15 April) with a standard deviation of 6.4 days over the 667 dated years from 812 to 1850 (own calculation, [OWID][owidkyoto]; series from [Aono and Kazui 2008][aono2008]). Robert Marsham's Norfolk record of 27 "indications of spring" runs from 1736 to 1947 ([Sparks and Carey 1995][sparks1995]).

**B. The dissonance.** The named events are leaving their dates.
- Kyoto: mean full-flowering day 103.4 for 1901 to 1950, 95.9 for 1991 to 2020, 94.2 (4 April) for 1997 to 2026, 91.2 (1 April) for 2017 to 2026. The two earliest dates in the whole record are 2023 (day 84, 25 March) and 2021 (day 85, 26 March); the earliest before them was 1409 (day 86). 2026 was day 88 (own calculation, [OWID][owidkyoto]). Human influence made a 2021-type date 15 times more likely and has shifted the mean season by over a week, "about half of which is due to urban warming" ([Christidis 2022][christidis2022]).
- Five long series from Kyoto, Britain, Geneva, Liestal and China: leaf-out or flowering in 1985 to 2020 was 6 days (China) to 30 days (Switzerland) earlier than before 1950 ([Vitasse 2022][vitasse2022], figures as reported in the [institute summary][wslnews]).
- UK: first flowering of 406 species is almost a month earlier after 1986 than before, 5.4 days per decade over 1952 to 2019 ([Büntgen 2022][buntgen2022]).
- Burgundy: grape harvest at Beaune began on average on 28 September from 1354 to 1987 and 13 days earlier in 1988 to 2018 ([Labbé 2019][labbe2019]).
- First frost: the Kyoto observatory's 1991 to 2020 normal is 24 November, a month after the "First frost" kō, and the observatory stopped recording first frost and first ice by eye from the winter of 2025 ([JMA Kyoto][jmakyoto]).
- The observing itself is thinning: the Japan Meteorological Agency announced in November 2020 a cut from 34 plant and 23 animal species at 105 stations to 6 plant stages at 9 sites, dropping animals ([Primack lab note][primackblog] on [Doi 2021][doi2021]). If carried out as announced, the swallow, bush-warbler and cicada kō lose their official check (inference).

Character: cumulative; visible as record-breaking years. Scale: one city (Kyoto) to continent.

**C. Cascades.** Immediate: festivals, tourism and school-year images tied to dates miss the event ("serious repercussions for the local economy" are raised by [Christidis 2022][christidis2022], not quantified there). Secondary: shared seasonal knowledge stops predicting, and people stop trusting it. Tertiary: when the official observers stop, the drift goes unrecorded. Amplifier: cities, since half of Kyoto's shift is urban warmth. Damper: calendars are re-edited (1685 is the precedent). Counterintuitive (own inference): the cherry kō of 26 to 30 March was early for its own time, since full flowering of mountain cherry in Kyoto averaged 16 April in 1601 to 1700; warming has moved the real event toward the calendar date, and in 2021 and 2023 past it. The cherry kō is now closer to right than when it was written.

**D. Confidence.**
- Kyoto, UK, Swiss and Burgundy shifts: OBSERVED, in the longest series that exist.
- Human cause of Kyoto's early extremes: ESTABLISHED CAUSAL by formal attribution, with the urban share stated.
- "The 72-season calendar is now wrong": mostly PLAUSIBLE-UNVERIFIED. No study testing kō dates against observations was found. The first-frost gap is OBSERVED for today, but the frost date of 1685 is unknown, and the kō were inherited from north China, so part of the gap is original. Species differ too: the historical series is mountain cherry, modern forecasts use the Somei-yoshino cultivar.
- Korean phenology network: not researched. Gap.
- Weakness for the project: a calendar that was never exact cannot simply "fall out of rhythm". The defensible statement is narrower: the spread of dates within which an event used to fall has been left on the early side in a few record years.

**E. Where it can be observed.** Kyoto series ([OWID][owidkyoto]); JMA cherry, plum, maple and ginkgo dates ([JMA][jmasakura]); DWD's ten phenological seasons with indicator plants (hazel, forsythia, apple, elder, lime, oak), which are a ready-made German seasonal calendar with open data ([DWD open data][dwdopen]; [UBA 2026][uba]); Nature's Calendar for the UK.

**F.** (i) Intervention leads: rewrite a local 72-season calendar from observed dates and revise it every decade; recruit observers for the events the agencies dropped (community, research group, national weather service). (ii) Invisible made perceptible: for each of 72 seasons, the historical spread of dates as a band and this year's date as a mark that sits inside it or, more and more often, before it.

---

## Which mismatches have direct evidence of harm to populations, and which are only shifts in timing with no shown harm?

### Takeaway
Population-level harm is shown in a small number of single-site or single-region studies (Dutch pied flycatchers, French roe deer, West Greenland caribou, English beech seed, a Japanese spring flower); most other cases are documented shifts in timing with no demonstrated effect on numbers, and several careful studies find populations buffered. Syntheses conclude that the evidence base cannot yet support a general claim.

### Cited Findings
- Pied flycatcher numbers fell about 90% in two decades in Dutch areas with an early food peak, and weakly or not at all where the peak was late — [Both 2006][both2006]
- Roe deer at Trois Fontaines: mismatch grew to 36 days, fawn early survival fell 40% per month of mismatch, population growth rate fell from 1.23 to 1.06 (1985 to 2011) — [Plard 2014][plard2014]
- West Greenland caribou: offspring production dropped fourfold as plant growth advanced — [Post and Forchhammer 2008][post2008]; not found in Alaska caribou — [Gustine 2017][gustine2017]
- European beech: synchrony loss cut pollination efficiency and raised seed predation; viable seed fell over 40 years — [Bogdziewicz 2020][bogdziewicz2020]; [Bogdziewicz 2023][bogdziewicz2023]
- *Corydalis ambigua*: lower seed set when flowering precedes bumblebee emergence — [Kudo and Ida 2013][kudo2013]; [Kudo and Cooper 2019][kudo2019]
- Snowshoe hares: weekly survival up to 7% lower when mismatched — [Zimova 2016][zimova2016]; the opposite in Yukon autumns (86.5% lower mortality risk) — [Kennah 2023][kennah2023]
- Barnacle geese: mismatch "reduces offspring survival" despite faster migration — [Lameris 2018][lameris2018]
- Great tits: mismatch reduces fledglings and second broods but "has not ... affected population growth" over almost four decades — [Reed 2013][reed2013sci]; [Reed, Jenouvrier and Visser 2013][reed2013jae]
- British songbirds: least-advancing species declined most, but population change "cannot be directly attributed" to asynchrony effects on productivity — [Franks 2018][franks2018]
- Of 109 papers on 129 taxa, all five criteria for showing a growing risk from temperature-driven asynchrony were assessed for two taxa — [Samplonius 2021][samplonius2021]
- No general support for the match-mismatch hypothesis across terrestrial antagonistic interactions — [Kharouba and Wolkovich 2023][kharouba2023]
- "There are just as many cases in which demographic mechanisms buffer population growth" — [Iler 2021][iler2021]
- Mismatch is "most clearly met in antagonistic interactions at high latitudes"; "limited evidence" in mutualisms — [Renner and Zohner 2018][renner2018]
- Bird advances are adaptive but incomplete, with "consistent selection for earlier timing" — [Radchuk 2019][radchuk2019]
- Global bird offspring production: 56.7% of 201 populations declining (17.4% significantly); population declines "driven only to a small degree by changes in the production of young" — [Halupka 2023][halupka2023]
- Timing shifts without shown harm: generalist bees keeping pace with plants — [Bartomeus 2011][bartomeus2011]; German plant-pollinator pairs converging — [Freimuth 2022][freimuth2022]; Wytham great tits tracking closely — [Charmantier 2008][charmantier2008]

### Inferences
- Harm is best supported where three things coincide: a short food or snow window, a consumer on a fixed cue (day length or an internal clock), and long individual-based data. That describes few species and almost no cities.
- Individual-level cost does not imply population decline; density dependence is the usual buffer.
- For the taxonomy, each record should carry two separate flags: "timing shift observed" and "population harm shown", and only records 3, 7 and 8 earn the second, each from one or two sites.

### Gaps
- No German or Berlin study linking mismatch to population change was found for any taxon.
- Pollinator population effects of mismatch: reviews say the work is "so far lacking"; nothing newer was found that fills it.
- The full text of Samplonius 2021 (which two taxa met all criteria) was not opened.

---

## What are the best-quantified rates of change for Europe and specifically Germany/Berlin?

### Takeaway
Europe's spring plant phases advanced about 2.5 days per decade over 1971 to 2000 and about 3.0 to 4.2 by the IPCC's later summary, while autumn leaf colouring moved only about 0.36 days per decade later; in Germany and Berlin the early-spring markers have moved roughly 12 to 17 days between the 1961 to 1990 and 1991 to 2020 periods and oak autumn colouring in Berlin hardly at all.

### Cited Findings
- Europe 1971 to 2000: spring and summer 2.5 days per decade earlier; 78% of records advanced; 2.5 days per °C — [Menzel 2006][menzel2006]
- Europe 1951 to 2018: about 90% of wild-plant spring and summer trends negative, about 60% significant; advances largest in 1978 to 2007 — [Menzel 2020][menzel2020]
- Plants: 3.0 to 4.2 days per decade in Europe, 5.5 in China, 0.9 in North America; autumn leaf fall 0.36 days per decade later in Europe; growing season +0.26 days per year; advance slowed in the 2000s — [IPCC AR6 WGII ch. 2][ipcc2]
- Sensitivity fell from 4.0 to 2.3 days per °C between 1980 to 1994 and 1999 to 2013 — [Fu 2015][fu2015]
- Animals: 2.88 days per decade since 1950 (preprint figure) — [Cohen 2018 preprint][cohenpre]
- European pollinators: mean flight date 6 days earlier over 60 years — [Duchenne 2020][duchenne2020]
- Alps: first spring activity of reptiles 5.7 and of terrestrial insects 6.0 days per decade earlier — [Vitasse 2021][vitasse2021]
- UK first flowering: 5.4 days per decade (1952 to 2019) — [Büntgen 2022][buntgen2022]
- Germany: hazel flowering 3 March to 14 February; phenological winter 120 to 101 days (1961 to 1990 against 1991 to 2020); Geisenheim blackthorn 2 to 3 weeks earlier since the 1990s — [DWD 2023][dwdtdt]
- Germany: growing season +26 days in trend since 1961, about 248 days in 2024; indicator flowering 12 to 22 days earlier in 2025 than 1960; oak leaf fall more than 7 days later — [UBA 2026][uba]
- Germany crops 1951 to 2004: 1.1 to 1.3 days per decade earlier; 3.73 to 4.31 days per °C — [Estrella 2007][estrella2007]
- Germany 2017 reference: apple flowering 1992 to 2016 mean about 27 April (20 April was seven days early) — [Munich Re 2018][munichre]
- Germany, own calculation from DWD station files (station means unweighted), 1961 to 1990 against 1991 to 2020: hazel −16.7 days (reproduces DWD's 3 March and 14 February); forsythia −9.4; apple flowering −9.6 (8 May to 28 April, later period 1991 to 2016); elder flowering −11.2; elder ripe fruit −12.6; oak leaf unfolding −9.1; oak leaf colouring +2.6. Trends 1951 to 2023: hazel −5.1, forsythia −2.5, apple −2.0, oak leaf-out −2.1, oak colouring +1.3 days per decade — [DWD open data][dwdopen]
- Berlin, own calculation, same periods, 18 Berlin stations pooled (0 to 11 reporting per year): hazel −12.5 days (2 March to 18 February); forsythia −12.3 (8 April to 26 March; only 22 baseline years); oak leaf unfolding −11.3 (6 May to 24 April); elder flowering −7.2; elder ripe fruit −7.0; oak leaf colouring +0.5 (14 to 15 October); oak leaf fall 1991 to 2020 mean 1 November with no earlier baseline; apple flowering has no Berlin records after 1990 in the file used — [DWD open data][dwdopen]

### Inferences
- In Berlin the oak's leafy season has lengthened by roughly eleven to twelve days, almost all at the spring end (own calculation; inference).
- Early-spring markers (hazel) move about twice as fast as late-spring ones (elder), matching the European finding that trends are "stronger in early spring" ([Menzel 2020][menzel2020]).
- Berlin's hazel shift is smaller than Germany's; the pooled Berlin stations may already have been early in the baseline because of city warmth. Not tested.

### Gaps
- No peer-reviewed Berlin-specific trend paper was opened; German apple bloom trends of about 2 days per decade (1951 to 2014) and 3 (1988 to 2014) were seen only in a search summary (S).
- Chmielewski's German fruit-tree papers ([Chmielewski 2004][chmielewski2004]; [Chmielewski and Rötzer 2001][chmielewski2001]) were confirmed to exist but their abstracts could not be opened (M), so their numbers are not quoted.
- The own calculations are unhomogenised and unweighted; they should be redone by station before publication.
- Animal rates for Germany (bird arrival, insect emergence): none found.

---

## Which effects travel between distant places and how strong is that evidence?

### Takeaway
The best evidence is for migratory birds: tracking tied a 2011 drought in the Horn of Africa to late arrival in northern Europe, and 55 years of passage data tie weather on African and Mediterranean stopovers to about 80% of year-to-year timing; links from there to breeding success exist for single species, and links to population trends are correlational.

### Cited Findings
- 2011: among the latest arrivals since 1950 of several trans-Saharan songbirds; tracked birds prolonged stopover in the drought-hit Horn of Africa; "a direct link at the individual level" — [Tøttrup 2012][tottrup2012]
- Weather at wintering and stopover grounds explains about 80% of interannual variation in spring passage of six trans-Saharan species; wind improvements over the Maghreb and Mediterranean allowed stronger advances — [Haest 2020][haest2020]
- Barn swallows arrive earlier in Italy after favourable African winters (NDVI), breed earlier and raise more second broods — [Saino 2003][saino2003]
- British migrants wintering in southern or humid-zone Africa show more negative trends than arid-zone winterers — [Ockendon 2012][ockendon2012]
- Species wintering south of the Sahara have accumulated more "thermal delay", and thermal delay correlates with decline — [Saino 2011][saino2011]
- Long-distance migrants declined in Dutch forests but not marshes, and more in western than northern Europe — [Both 2009][both2009]
- Barnacle geese shorten a 3,000 km migration yet still breed late — [Lameris 2018][lameris2018]
- Pollen: in Bavaria 63% of early-season pollen came from non-local sources, a median 17 days ahead of local flowering — [Menzel 2021][menzel2021]
- Sea-ice decline to inland plant timing to caribou calf production in West Greenland — [Kerby and Post 2013][kerby2013]
- Extra spring transpiration over Europe is carried to central Siberia in models, offsetting soil drying there — [Lian 2020][lian2020] (other cluster; modelled)

### Inferences
- Strength ranking: tracked birds in one event (OBSERVED, mechanism clear) > multi-decade statistical links to stopover weather (CORRELATION, strong) > links from winter quarters to population trends (CORRELATION, confounded by land use in Africa) > the sea-ice chain (CORRELATION, one site) > atmospheric moisture links (MODELLED).
- No opened source follows one chain from Sahel rainfall through arrival date and breeding success to population size in a single analysis. Stating such a chain as established would overreach.
- The Bavarian pollen result is a second, little-known kind of travel: the season in the air arrives before the season on the ground.

### Gaps
- The site behind the 55-year German passage series is not named in the abstract of Haest 2020.
- Sahel rainfall specifically (as distinct from the Horn of Africa or NDVI): no opened source quantifies its effect on birds breeding in Germany.
- Carry-over effects on survival the following year: not found.

---

## Where is the popular story stronger than the science?

### Takeaway
"Nature is falling out of sync" overstates what is shown: timing has shifted almost everywhere, but relative timing has changed with no consistent direction, harm to populations is shown in few cases, and several headline examples (pollinators, frost, chill, autumn, coat colour) have published counter-evidence.

### Cited Findings
- Synchrony between 54 species pairs changed by 6.1 days per decade but with "no consistency in the direction of shifts" (31 pairs closer, 23 further apart, as read from the full text) — [Kharouba 2018][kharoubapmc]
- The prediction that asynchronies are generally increasing "is not supported" — [IPCC AR6 WGII ch. 2][ipcc2]
- "We thus lack a robust evidence base from which to draw general conclusions" — [Samplonius 2021][samplonius2021]
- Pollinators: generalist bees keep pace — [Bartomeus 2011][bartomeus2011]; German plant-pollinator synchrony has increased — [Freimuth 2022][freimuth2022]; networks probably robust — [Hegland 2009][hegland2009]
- Frost: risk fell in North America — [Zohner 2020][zohner2020]; trends in Europe diverge by species and region — [Ma 2019][ma2019]; projected to fall on the Luxembourg Moselle — [Munich Re 2018][munichre]
- Winter chill: no significant national trend in Germany — [Luedeling 2009 Germany][luedeling2009de]; the common Chilling Hours measure exaggerates losses — [Luedeling 2012][luedeling2012]
- Autumn: the "ever longer growing season" is contested in both directions — [Zani 2020][zani2020]; [Norby 2021][norby2021]; [Lu and Keenan 2022][lu2022]; [Zohner 2023][zohner2023]
- Ticks: non-climatic factors increasingly important in much of Europe — [Medlock 2013][medlock2013]; hard to implicate climate as main cause of disease rise — [Gray 2009][gray2009]
- Pollen: temperature not the major factor in European pollen amounts — [Ziello 2012][ziello2012]
- Coat colour: mismatch improved hare survival in Yukon autumns — [Kennah 2023][kennah2023]
- Caribou: no forage mismatch in Alaska — [Gustine 2017][gustine2017]
- Birds: migration timing is more flexible than assumed — [Haest 2020][haest2020]; the internal clock has evolved — [Helm 2019][helm2019]
- Experiments under-predict field responses, so chamber results cannot simply be scaled up — [Wolkovich 2012][wolkovich2012]

### Inferences
- The project's "out of rhythm" framing is strongest as a statement about pairs and places (this flower and this bee, this wood), and weakest as a general law.
- Three honest reframings: (1) everything is moving, at different speeds, and sometimes toward each other; (2) the fixed partner is often a human one (calendar, harvest contract, vaccination advice, festival date); (3) the instruments are going out of step too, as observing programmes shrink ([Doi 2021][doi2021]; [JMA Kyoto][jmakyoto]; [NASA record for VIIRS][cmrviirs]).
- The cherry-blossom kō is a caution: the calendar date was early when written, and warming has brought the event toward it (own inference from [OWID][owidkyoto] and [nippon.com][nipponko]).

### Gaps
- No study was found that tests public belief against the evidence; "popular story" here means the framing common in press coverage and is my characterisation.
- IPBES assessments were not opened.
- Work published after mid-2026 was not systematically searched.

---

## Reference list and verification status

Links are DOI resolvers unless a page address is given. For codes A and M the page actually opened was the Crossref record for that DOI (`api.crossref.org/works/<DOI>`), plus the OpenAlex or PubMed copy of the abstract for A; publisher pages mostly refused automated reading.

Own calculations
- German weather service files: `PH_Jahresmelder_Wildwachsende_Pflanze_{Hasel,Forsythie,Schwarzer_Holunder,Stiel-Eiche}_*_2024_hist.txt` and `PH_Jahresmelder_Obst_Apfel_1925_2024_hist.txt` from the open server; phase 5 flowering begins, 4 leaf unfolding, 31 leaf colouring, 32 leaf fall, 62 first ripe fruit; yearly mean over reporting stations; Berlin = station ids 12130 to 12147; period means need at least 20 years; linear trend by least squares. Data end 2023 for most series.
- Kyoto: CSV from Our World in Data (838 dated years, 812 to 2026); period means and standard deviations of day of year.

Syntheses and general
- Menzel A. et al. 2006. European phenological response to climate change matches the warming pattern. Global Change Biology 12:1969. DOI 10.1111/j.1365-2486.2006.01193.x. **A**
- Menzel A., Yuan Y., Matiu M., Sparks T., Scheifinger H., Gehrig R., Estrella N. 2020. Climate change fingerprints in recent European plant phenology. Global Change Biology 26:2599–2612. DOI 10.1111/gcb.15000. **A**
- Parmesan C. et al. 2022. Terrestrial and Freshwater Ecosystems and Their Services. IPCC AR6 WGII chapter 2, pp. 197–378. DOI 10.1017/9781009325844.004. **F** (chapter PDF downloaded from ipcc.ch and sections 2.4.2.4 and 2.4.2.5 read; Table 2.2 text is from PDF extraction)
- Thackeray S.J. et al. 2016. Phenological sensitivity to climate across taxa and trophic levels. Nature 535:241–245. DOI 10.1038/nature18608. **A**
- Cohen J.M., Lajeunesse M.J., Rohr J.R. 2018. A global synthesis of animal phenological responses to climate change. Nature Climate Change 8:224–228. DOI 10.1038/s41558-018-0067-3. **M**; numbers from the bioRxiv preprint (10.1101/164806), **F**
- Kharouba H.M., Ehrlén J., Gelman A., Bolmgren K., Allen J.M., Travers S.E., Wolkovich E.M. 2018. Global shifts in the phenological synchrony of species interactions over recent decades. PNAS 115:5211–5216. DOI 10.1073/pnas.1714511115. **F** (PMC5960279)
- Samplonius J.M. et al. 2021. Strengthening the evidence base for temperature-mediated phenological asynchrony and its impacts. Nature Ecology & Evolution 5:155–164. DOI 10.1038/s41559-020-01357-0. **A**
- Renner S.S., Zohner C.M. 2018. Climate change and phenological mismatch in trophic interactions among plants, insects, and vertebrates. Annual Review of Ecology, Evolution, and Systematics 49:165–182. DOI 10.1146/annurev-ecolsys-110617-062535. **A**
- Kharouba H.M., Wolkovich E.M. 2020. Disconnects between ecological theory and data in phenological mismatch research. Nature Climate Change 10:406–415. DOI 10.1038/s41558-020-0752-x. **M**
- Kharouba H.M., Wolkovich E.M. 2023. Lack of evidence for the match-mismatch hypothesis across terrestrial trophic interactions. Ecology Letters 26:955–964. DOI 10.1111/ele.14185. **A**
- Visser M.E., Both C. 2005. Shifts in phenology due to global climate change: the need for a yardstick. Proceedings of the Royal Society B 272:2561–2569. DOI 10.1098/rspb.2005.3356. **A** (finding: of 11 cases, the focal species shifted too little in five and too much in three)
- Visser M.E., Gienapp P. 2019. Evolutionary and demographic consequences of phenological mismatches. Nature Ecology & Evolution 3:879–885. DOI 10.1038/s41559-019-0880-8. **A**
- Iler A.M., CaraDonna P.J., Forrest J.R.K., Post E. 2021. Demographic consequences of phenological shifts in response to climate change. Annual Review of Ecology, Evolution, and Systematics 52:221–245. DOI 10.1146/annurev-ecolsys-011921-032939. **A**
- Radchuk V. et al. 2019. Adaptive responses of animals to climate change are most likely insufficient. Nature Communications 10. DOI 10.1038/s41467-019-10924-4. **A**
- Cushing D.H. 1990. Plankton production and year-class strength in fish populations: an update of the match/mismatch hypothesis. Advances in Marine Biology 26:249–293. DOI 10.1016/S0065-2881(08)60202-3. **M**
- Piao S. et al. 2019. Plant phenology and global climate change: current progresses and challenges. Global Change Biology 25:1922–1940. DOI 10.1111/gcb.14619. **A**
- Wolkovich E.M. et al. 2012. Warming experiments underpredict plant phenological responses to climate change. Nature 485:494–497. DOI 10.1038/nature11014. **A**
- Vitasse Y. et al. 2021. Phenological and elevational shifts of plants, animals and fungi under climate change in the European Alps. Biological Reviews 96:1816–1835. DOI 10.1111/brv.12727. **A**
- Vitasse Y., Baumgarten F., Zohner C.M., Rutishauser T., Pietragalla B., Gehrig R., Dai J., Wang H., Aono Y., Sparks T.H. 2022. The great acceleration of plant phenological shifts. Nature Climate Change 12:300–302. DOI 10.1038/s41558-022-01283-y. **M**; numbers from the WSL institute summary at waldwissen.net, **F**
- Büntgen U., Piermattei A., Krusic P.J., Esper J., Sparks T., Crivellaro A. 2022. Plants in the UK flower a month earlier under recent warming. Proceedings of the Royal Society B 289. DOI 10.1098/rspb.2021.2456. **A**

Record 1 (cues and chilling)
- Fu Y.H. et al. 2015. Declining global warming effects on the phenology of spring leaf unfolding. Nature 526:104–107. DOI 10.1038/nature15402. **A**
- Fu Y.H. et al. 2019. Daylength helps temperate deciduous trees to leaf-out at the optimal time. Global Change Biology 25:2410–2418. DOI 10.1111/gcb.14633. **A**
- Laube J., Sparks T.H., Estrella N., Höfler J., Ankerst D.P., Menzel A. 2014. Chilling outweighs photoperiod in preventing precocious spring development. Global Change Biology 20:170–182. DOI 10.1111/gcb.12360. **A**
- Zohner C.M., Benito B.M., Svenning J.-C., Renner S.S. 2016. Day length unlikely to constrain climate-driven shifts in leaf-out times of northern woody plants. Nature Climate Change 6:1120–1123. DOI 10.1038/nclimate3138. **A**
- Körner C., Basler D. 2010. Phenology under global warming. Science 327:1461–1462. DOI 10.1126/science.1186473. **A** (one-line abstract)
- Ettinger A.K. et al. 2020. Winter temperatures predominate in spring phenological responses to warming. Nature Climate Change 10:1137–1142. DOI 10.1038/s41558-020-00917-3. **M** (cited by AR6; not used for numbers)
- Vitasse Y., Signarbieux C., Fu Y.H. 2018 (online 2017). Global warming leads to more uniform spring phenology across elevations. PNAS 115:1004–1008. DOI 10.1073/pnas.1717342115. **A**
- Asse D. et al. 2018. Warmer winters reduce the advance of tree spring phenology induced by warmer springs in the Alps. Agricultural and Forest Meteorology 252:220–230. DOI 10.1016/j.agrformet.2018.01.030. **M** (not used for numbers)
- Yu H., Luedeling E., Xu J. 2010. Winter and spring warming result in delayed spring phenology on the Tibetan Plateau. PNAS 107:22151–22156. DOI 10.1073/pnas.1012490107. **A**
- Chen H., Zhu Q., Wu N., Wang Y. et al. 2011. Delayed spring phenology on the Tibetan Plateau may also be attributable to other factors than winter and spring warming. PNAS. DOI 10.1073/pnas.1100091108. **M** (found by title search)
- Luedeling E., Girvetz E.H., Semenov M.A., Brown P.H. 2011. Climate change affects winter chill for temperate fruit and nut trees. PLoS ONE 6:e20155. DOI 10.1371/journal.pone.0020155. **A**
- Luedeling E., Zhang M., Girvetz E.H. 2009. Climatic changes lead to declining winter chill for fruit and nut trees in California during 1950–2099. PLoS ONE 4:e6166. DOI 10.1371/journal.pone.0006166. **A**
- Luedeling E., Blanke M., Gebauer J. 2009. Auswirkungen des Klimawandels auf die Verfügbarkeit von Kältewirkung (Chilling) für Obstgehölze in Deutschland. Erwerbs-Obstbau 51:81–94. DOI 10.1007/s10341-009-0085-4. **A**
- Luedeling E. 2012. Climate change impacts on winter chill for temperate fruit and nut production: a review. Scientia Horticulturae 144:218–229. DOI 10.1016/j.scienta.2012.07.011. **A**
- Legave J.-M., Blanke M., Christen D., Giovannini D., Mathieu V., Oger R. 2013 (online 2012). A comprehensive overview of the spatial and temporal variability of apple bud dormancy release and blooming phenology in Western Europe. International Journal of Biometeorology 57:317–331. DOI 10.1007/s00484-012-0551-9. **A**
- Estrella N., Sparks T.H., Menzel A. 2007. Trends and temperature response in the phenology of crops in Germany. Global Change Biology 13:1737–1747. DOI 10.1111/j.1365-2486.2007.01374.x. **A**
- Chmielewski F.-M., Rötzer T. 2001. Response of tree phenology to climate change across Europe. Agricultural and Forest Meteorology 108:101–112. DOI 10.1016/S0168-1923(01)00233-7. **M**
- Chmielewski F.-M., Müller A., Bruns E. 2004. Climate changes and trends in phenology of fruit trees and field crops in Germany, 1961–2000. Agricultural and Forest Meteorology 121:69–78. DOI 10.1016/S0168-1923(03)00161-8. **M**
- Lian X. et al. 2020. Summer soil drying exacerbated by earlier spring greening of northern vegetation. Science Advances 6. DOI 10.1126/sciadv.aax0255. **A**

Record 2 (pollinators)
- Bartomeus I. et al. 2011. Climate-associated phenological advances in bee pollinators and bee-pollinated plants. PNAS 108:20645–20649. DOI 10.1073/pnas.1115559108. **A**
- Kudo G., Ida T.Y. 2013. Early onset of spring increases the phenological mismatch between plants and pollinators. Ecology 94:2311–2320. DOI 10.1890/12-2003.1. **A**
- Kudo G., Cooper E.J. 2019. When spring ephemerals fail to meet pollinators: mechanism of phenological mismatch and its impact on plant reproduction. Proceedings of the Royal Society B 286:20190573. DOI 10.1098/rspb.2019.0573. **A**
- Schenk M., Krauss J., Holzschuh A. 2018 (online 2017). Desynchronizations in bee–plant interactions cause severe fitness losses in solitary bees. Journal of Animal Ecology 87:139–149. DOI 10.1111/1365-2656.12694. **A**
- Kehrberger S., Holzschuh A. 2019. Warmer temperatures advance flowering in a spring plant more strongly than emergence of two solitary spring bee species. PLoS ONE 14:e0218824. DOI 10.1371/journal.pone.0218824. **A**
- Freimuth J., Bossdorf O., Scheepens J.F., Willems F.M. 2022. Climate warming changes synchrony of plants and pollinators. Proceedings of the Royal Society B 289. DOI 10.1098/rspb.2021.2142. **A**
- Duchenne F. et al. 2020 (online 2019). Phenological shifts alter the seasonal structure of pollinator assemblages in Europe. Nature Ecology & Evolution 4:115–121. DOI 10.1038/s41559-019-1062-4. **A**
- Forrest J.R.K. 2015 (online 2014). Plant–pollinator interactions and phenological change: what can we learn about climate impacts from experiments and observations? Oikos 124:4–13. DOI 10.1111/oik.01386. **A**
- Hegland S.J., Nielsen A., Lázaro A., Bjerknes A.-L., Totland Ø. 2009. How does climate warming affect plant-pollinator interactions? Ecology Letters 12:184–195. DOI 10.1111/j.1461-0248.2008.01269.x. **A**
- Thomson J.D. 2010. Flowering phenology, fruiting success and progressive deterioration of pollination in an early-flowering geophyte. Philosophical Transactions of the Royal Society B 365:3187–3199. DOI 10.1098/rstb.2010.0115. **A**
- Pyke G.H., Thomson J.D., Inouye D.W., Miller T.J. 2016. Effects of climate change on phenologies and distributions of bumble bees and the plants they visit. Ecosphere 7. DOI 10.1002/ecs2.1267. **A**

Record 3 (birds and the food peak)
- Visser M.E., van Noordwijk A.J., Tinbergen J.M., Lessells C.M. 1998. Warmer springs lead to mistimed reproduction in great tits (*Parus major*). Proceedings of the Royal Society B 265:1867–1870. DOI 10.1098/rspb.1998.0514. **A**
- Visser M.E., Holleman L.J.M. 2001. Warmer springs disrupt the synchrony of oak and winter moth phenology. Proceedings of the Royal Society B 268:289–294. DOI 10.1098/rspb.2000.1363. **A**
- Both C., Visser M.E. 2001. Adjustment to climate change is constrained by arrival date in a long-distance migrant bird. Nature 411:296–298. DOI 10.1038/35077063. **A**
- Both C., Bouwhuis S., Lessells C.M., Visser M.E. 2006. Climate change and population declines in a long-distance migratory bird. Nature 441:81–83. DOI 10.1038/nature04539. **A**
- Both C., Van Turnhout C.A.M., Bijlsma R.G., Siepel H., Van Strien A.J., Foppen R.P.B. 2010 (online 2009). Avian population consequences of climate change are most severe for long-distance migrants in seasonal habitats. Proceedings of the Royal Society B 277:1259–1266. DOI 10.1098/rspb.2009.1525. **A**
- Reed T.E., Grøtan V., Jenouvrier S., Sæther B.-E., Visser M.E. 2013. Population growth in a wild bird is buffered against phenological mismatch. Science 340:488–491. DOI 10.1126/science.1232870. **A**
- Reed T.E., Jenouvrier S., Visser M.E. 2013 (online 2012). Phenological mismatch strongly affects individual fitness but not population demography in a woodland passerine. Journal of Animal Ecology 82:131–144. DOI 10.1111/j.1365-2656.2012.02020.x. **A**
- Charmantier A., McCleery R.H., Cole L.R., Perrins C., Kruuk L.E.B., Sheldon B.C. 2008. Adaptive phenotypic plasticity in response to climate change in a wild bird population. Science 320:800–803. DOI 10.1126/science.1157174. **A**
- Burgess M.D. et al. 2018. Tritrophic phenological match–mismatch in space and time. Nature Ecology & Evolution 2:970–975. DOI 10.1038/s41559-018-0543-1. **A**
- Franks S.E. et al. 2018 (online 2017). The sensitivity of breeding songbirds to changes in seasonal timing is linked to population change but cannot be directly attributed to the effects of trophic asynchrony on productivity. Global Change Biology 24:957–971. DOI 10.1111/gcb.13960. **A**
- Saino N. et al. 2011 (online 2010). Climate warming, ecological mismatch at arrival and population decline in migratory birds. Proceedings of the Royal Society B 278:835–842. DOI 10.1098/rspb.2010.1778. **A**
- Saino N., Szép T., Romano M., Rubolini D., Spina F., Møller A.P. 2004 (online 2003). Ecological conditions during winter predict arrival date at the breeding quarters in a trans-Saharan migratory bird. Ecology Letters 7:21–25. DOI 10.1046/j.1461-0248.2003.00553.x. **A**
- Møller A.P., Rubolini D., Lehikoinen E. 2008. Populations of migratory bird species that did not show a phenological response to climate change are declining. PNAS 105:16195–16200. DOI 10.1073/pnas.0803825105. **A**
- Tøttrup A.P. et al. 2012. Drought in Africa caused delayed arrival of European songbirds. Science 338:1307. DOI 10.1126/science.1227548. **A**
- Haest B., Hüppop O., Bairlein F. 2020. Weather at the winter and stopover areas determines spring migration onset, progress, and advancements in Afro-Palearctic migrant birds. PNAS 117:17056–17062. DOI 10.1073/pnas.1920448117. **A**
- Ockendon N., Hewson C.M., Johnston A., Atkinson P.W. 2012. Declines in British-breeding populations of Afro-Palaearctic migrant birds are linked to bioclimatic wintering zone in Africa, possibly via constraints on arrival time advancement. Bird Study 59:111–125. DOI 10.1080/00063657.2011.645798. **A**
- Helm B., Van Doren B.M., Hoffmann D., Hoffmann U. 2019. Evolutionary response to climate change in migratory pied flycatchers. Current Biology 29:3714–3719. DOI 10.1016/j.cub.2019.08.072. **A**
- Samplonius J.M., Both C. 2019. Climate change may affect fatal competition between two bird species. Current Biology 29:327–331. DOI 10.1016/j.cub.2018.11.063. **A**
- van Asch M., Salis L., Holleman L.J.M., van Lith B., Visser M.E. 2013 (online 2012). Evolutionary response of the egg hatching date of a herbivorous insect under climate change. Nature Climate Change 3:244–248. DOI 10.1038/nclimate1717. **M**; finding seen in search summary only (**S**)
- Schaper S.V., Rueda C., Sharp P.J., Dawson A., Visser M.E. 2011. Spring phenology does not affect timing of reproduction in the great tit (*Parus major*). Journal of Experimental Biology 214:3664–3671. DOI 10.1242/jeb.059543. **A**
- Lameris T.K. et al. 2018. Arctic geese tune migration to a warming climate but still suffer from a phenological mismatch. Current Biology 28:2467–2473. DOI 10.1016/j.cub.2018.05.077. **A**
- Schmaljohann H., Both C. 2017. The limits of modifying migration speed to adjust to climate change. Nature Climate Change 7:573–576. DOI 10.1038/nclimate3336. **M** (not used for numbers)
- Mayor S.J. et al. 2017. Increasing phenological asynchrony between spring green-up and arrival of migratory birds. Scientific Reports 7. DOI 10.1038/s41598-017-02045-z. **A**
- Youngflesh C. et al. 2021. Migratory strategy drives species-level variation in bird sensitivity to vegetation green-up. Nature Ecology & Evolution 5:987–994. DOI 10.1038/s41559-021-01442-y. **A** (not cited in the text; North America, 56 species, long-distance migrants less synchronous)
- Lehikoinen A. et al. 2019. Phenology of the avian spring migratory passage in Europe and North America: asymmetric advancement in time and increase in duration. Ecological Indicators 101:985–991. DOI 10.1016/j.ecolind.2019.01.083. **M** (not used for numbers)
- Halupka L. et al. 2023. The effect of climate change on avian offspring production: a global meta-analysis. PNAS 120. DOI 10.1073/pnas.2208389120. **A**

Record 4 (frost)
- Zohner C.M. et al. 2020. Late-spring frost risk between 1959 and 2017 decreased in North America but increased in Europe and Asia. PNAS 117:12192–12200. DOI 10.1073/pnas.1920816117. **A**
- Ma Q., Huang J.-G., Hänninen H., Berninger F. 2019 (online 2018). Divergent trends in the risk of spring frost damage to trees in Europe with recent warming. Global Change Biology 25:351–360. DOI 10.1111/gcb.14479. **A**
- Vitasse Y., Schneider L., Rixen C., Christen D., Rebetez M. 2018. Increase in the risk of exposure of forest and fruit trees to spring frosts at higher elevations in Switzerland over the last four decades. Agricultural and Forest Meteorology 248:60–69. DOI 10.1016/j.agrformet.2017.09.005. **M**
- Vitasse Y., Rebetez M. 2018. Unprecedented risk of spring frost damage in Switzerland and Germany in 2017. Climatic Change 149:233–246. DOI 10.1007/s10584-018-2234-y. **M**; finding seen in search summary only (**S**)
- Vautard R. et al. 2023. Human influence on growing-period frosts like in early April 2021 in central France. Natural Hazards and Earth System Sciences 23:1045–1058. DOI 10.5194/nhess-23-1045-2023. **A**
- Lamichhane J.R. 2021. Rising risks of late-spring frosts in a changing climate. Nature Climate Change 11:554–555. DOI 10.1038/s41558-021-01090-x. **M** (not used for numbers)
- Gu L. et al. 2008. The 2007 eastern US spring freeze: increased cold damage in a warming world? BioScience 58:253–262. DOI 10.1641/B580311. **A**
- Munich Re (Faust E., Herbold J. named as experts) 2018. Spring frost losses and climate change – not a contradiction in terms. Published 29 January 2018. https://www.munichre.com/en/insights/natural-disaster-and-climate-change/spring-frost-losses-climate-change-2018.html. **F** (insurer's own analysis, not peer reviewed)

Record 5 (autumn)
- Zani D., Crowther T.W., Mo L., Renner S.S., Zohner C.M. 2020. Increased growing-season productivity drives earlier autumn leaf senescence in temperate trees. Science 370:1066–1071. DOI 10.1126/science.abd8911. **A**
- Zohner C.M. et al. 2023. Effect of climate warming on the timing of autumn leaf senescence reverses after the summer solstice. Science 381. DOI 10.1126/science.adf5098. **A**
- Norby R.J. 2021. Comment on "Increased growing-season productivity drives earlier autumn leaf senescence in temperate trees". Science 371. DOI 10.1126/science.abg1438. **A**
- Lu X., Keenan T.F. 2022. No evidence for a negative effect of growing season photosynthesis on leaf senescence timing. Global Change Biology 28:3083–3093. DOI 10.1111/gcb.16104. **A**
- Piao S. et al. 2008. Net carbon dioxide losses of northern ecosystems in response to autumn warming. Nature 451:49–52. DOI 10.1038/nature06444. **A**
- Buermann W. et al. 2018. Widespread seasonal compensation effects of spring warming on northern plant productivity. Nature 562:110–114. DOI 10.1038/s41586-018-0555-7. **A**
- Keenan T.F. et al. 2014. Net carbon uptake has increased through warming-induced changes in temperate forest phenology. Nature Climate Change 4:598–604. DOI 10.1038/nclimate2253. **M** (not cited in the text)
- Gallinat A.S., Primack R.B., Wagner D.L. 2015. Autumn, the neglected season in climate change research. Trends in Ecology & Evolution 30:169–176. DOI 10.1016/j.tree.2015.01.004. **A**

Record 6 (pests, vectors, pollen)
- Jönsson A.M., Appelberg G., Harding S., Bärring L. 2009. Spatio-temporal impact of climate change on the activity and voltinism of the spruce bark beetle, *Ips typographus*. Global Change Biology 15:486–499. DOI 10.1111/j.1365-2486.2008.01742.x. **A**
- Jakoby O., Lischke H., Wermelinger B. 2019. Climate change alters elevational phenology patterns of the European spruce bark beetle (*Ips typographus*). Global Change Biology 25:4048–4063. DOI 10.1111/gcb.14766. **A**
- Baier P., Pennerstorfer J., Schopf A. 2007. PHENIPS: a comprehensive phenology model of *Ips typographus* as a tool for hazard rating of bark beetle infestation. Forest Ecology and Management 249:171–186. DOI 10.1016/j.foreco.2007.05.020. **M**
- Hlásny T. et al. 2021. Bark beetle outbreaks in Europe: state of knowledge and ways forward for management. Current Forestry Reports 7:138–165. DOI 10.1007/s40725-021-00142-x. **M**
- Thonfeld F. et al. 2022. A first assessment of canopy cover loss in Germany's forests after the 2018–2020 drought years. Remote Sensing 14:562. DOI 10.3390/rs14030562. **A**
- Gray J.S., Dautel H., Estrada-Peña A., Kahl O., Lindgren E. 2009. Effects of climate change on ticks and tick-borne diseases in Europe. Interdisciplinary Perspectives on Infectious Diseases 2009:593232. DOI 10.1155/2009/593232. **A**
- Probst J. et al. 2023. Winter activity of questing ticks (*Ixodes ricinus* and *Dermacentor reticulatus*) in Germany: evidence from quasi-natural tick plots, field studies and a tick submission study. Ticks and Tick-borne Diseases 14:102225. DOI 10.1016/j.ttbdis.2023.102225. **A**
- Dautel H., Dippel C., Kämmer D., Werkhausen A., Kahl O. 2008. Winter activity of *Ixodes ricinus* in a Berlin forest. International Journal of Medical Microbiology 298:50–54. DOI 10.1016/j.ijmm.2008.01.010. **M**
- Medlock J.M. et al. 2013. Driving forces for changes in geographical distribution of *Ixodes ricinus* ticks in Europe. Parasites & Vectors 6:1. DOI 10.1186/1756-3305-6-1. **A**
- Jaenson T.G.T., Jaenson D.G.E., Eisen L., Petersson E., Lindgren E. 2012. Changes in the geographical distribution and abundance of the tick *Ixodes ricinus* during the past 30 years in Sweden. Parasites & Vectors 5:8. DOI 10.1186/1756-3305-5-8. **A**
- Ziska L.H. et al. 2019. Temperature-related changes in airborne allergenic pollen abundance and seasonality across the northern hemisphere: a retrospective data analysis. The Lancet Planetary Health 3:e124–e131. DOI 10.1016/S2542-5196(19)30015-4. **A**
- Anderegg W.R.L., Abatzoglou J.T., Anderegg L.D.L., Bielory L., Kinney P.L., Ziska L. 2021. Anthropogenic climate change is worsening North American pollen seasons. PNAS 118. DOI 10.1073/pnas.2013284118. **A**
- Ziello C. et al. 2012. Changes to airborne pollen counts across Europe. PLoS ONE 7:e34076. DOI 10.1371/journal.pone.0034076. **A**
- Menzel A., Ghasemifard H., Yuan Y., Estrella N. 2021. A first pre-season pollen transport climatology to Bavaria, Germany. Frontiers in Allergy 2. DOI 10.3389/falgy.2021.627863. **A**
- Werchan B., Werchan M., Mücke H.-G., Bergmann K.-C. 2018. Spatial distribution of pollen-induced symptoms within a large metropolitan area: Berlin, Germany. Aerobiologia 34:539–556. DOI 10.1007/s10453-018-9529-3. **M** (not cited in the text; a Berlin pollen source for a later stage)
- Umweltbundesamt pollen page (no significant national trend in pollen-trap series). https://www.umweltbundesamt.de/en/node/40859. **S**, NOT VERIFIED

Record 7 (mammals)
- Mills L.S., Zimova M., Oyler J., Running S., Abatzoglou J.T., Lukacs P.M. 2013. Camouflage mismatch in seasonal coat color due to decreased snow duration. PNAS 110:7360–7365. DOI 10.1073/pnas.1222724110. **A**
- Zimova M., Mills L.S., Nowak J.J. 2016. High fitness costs of climate change-induced camouflage mismatch. Ecology Letters 19:299–307. DOI 10.1111/ele.12568. **A**
- Mills L.S. et al. 2018. Winter color polymorphisms identify global hot spots for evolutionary rescue from climate change. Science 359:1033–1036. DOI 10.1126/science.aan8097. **A**
- Zimova M., Giery S.T., Newey S., Nowak J.J., Spencer M., Mills L.S. 2020. Lack of phenological shift leads to increased camouflage mismatch in mountain hares. Proceedings of the Royal Society B 287:20201786. DOI 10.1098/rspb.2020.1786. **A**
- Atmeh K., Andruszkiewicz A., Zub K. 2018. Climate change is affecting mortality of weasels due to camouflage mismatch. Scientific Reports 8. DOI 10.1038/s41598-018-26057-5. **A**
- Kennah J.L. et al. 2023 (online 2022). Coat color mismatch improves survival of a keystone boreal herbivore: energetic advantages exceed lost camouflage. Ecology 104. DOI 10.1002/ecy.3882. **A**
- Plard F. et al. 2014. Mismatch between birth date and vegetation phenology slows the demography of roe deer. PLoS Biology 12:e1001828. DOI 10.1371/journal.pbio.1001828. **F**
- Post E., Forchhammer M.C. 2008 (online 2007). Climate change reduces reproductive success of an Arctic herbivore through trophic mismatch. Philosophical Transactions of the Royal Society B 363:2367–2373. DOI 10.1098/rstb.2007.2207. **A**
- Kerby J.T., Post E. 2013. Advancing plant phenology and reduced herbivore production in a terrestrial system associated with sea ice decline. Nature Communications 4. DOI 10.1038/ncomms3514. **A**
- Gustine D. et al. 2017. Advancing the match-mismatch framework for large herbivores in the Arctic: evaluating the evidence for a trophic mismatch in caribou. PLoS ONE 12:e0171807. DOI 10.1371/journal.pone.0171807. **A**

Record 8 (mast seeding)
- Bogdziewicz M., Kelly D., Thomas P.A., Lageard J.G.A., Hacket-Pain A. 2020. Climate warming disrupts mast seeding and its fitness benefits in European beech. Nature Plants 6:88–94. DOI 10.1038/s41477-020-0592-8. **A**
- Bogdziewicz M., Hacket-Pain A., Kelly D., Thomas P.A., Lageard J., Tanentzap A.J. 2021. Climate warming causes mast seeding to break down by reducing sensitivity to weather cues. Global Change Biology 27:1952–1961. DOI 10.1111/gcb.15560. **A**
- Bogdziewicz M. et al. 2023. Reproductive collapse in European beech results from declining pollination efficiency in large trees. Global Change Biology 29:4595–4604. DOI 10.1111/gcb.16730. **A**
- Foest J.J. et al. 2024. Widespread breakdown in masting in European beech due to rising summer temperatures. Global Change Biology 30. DOI 10.1111/gcb.17307. **A**
- Hacket-Pain A., Bogdziewicz M. 2021. Climate change and plant reproduction: trends and drivers of mast seeding change. Philosophical Transactions of the Royal Society B 376. DOI 10.1098/rstb.2020.0379. **A**
- Nussbaumer A. et al. 2016. Patterns of mast fruiting of common beech, sessile and common oak, Norway spruce and Scots pine in Central and Northern Europe. Forest Ecology and Management 363:237–251. DOI 10.1016/j.foreco.2015.12.033. **M**
- Reil D., Imholt C., Eccard J.A., Jacob J. 2015. Beech fructification and bank vole population dynamics: combined analyses of promoters of human Puumala virus infections in Germany. PLoS ONE 10:e0134124. DOI 10.1371/journal.pone.0134124. **A**
- Brugger K., Walter M., Chitimia-Dobler L., Dobler G., Rubel F. 2018. Forecasting next season's *Ixodes ricinus* nymphal density: the example of southern Germany 2018. Experimental and Applied Acarology 75:281–288. DOI 10.1007/s10493-018-0267-6. **A**
- Bregnard C., Rais O., Herrmann C., Kahl O., Brugger K., Voordouw M.J. 2021. Beech tree masting explains the inter-annual variation in the fall and spring peaks of *Ixodes ricinus* ticks with different time lags. Parasites & Vectors 14. DOI 10.1186/s13071-021-05076-8. **A**

Record 9 (long records and calendars)
- Aono Y., Kazui K. 2008 (online 2007). Phenological data series of cherry tree flowering in Kyoto, Japan, and its application to reconstruction of springtime temperatures since the 9th century. International Journal of Climatology 28:905–914. DOI 10.1002/joc.1594. **A**
- Our World in Data. Date of the peak cherry tree blossom in Kyoto (data: Aono and Kazui 2008; Aono and Saito 2010; Katata 2026; last updated 16 April 2026). https://ourworldindata.org/grapher/date-of-the-peak-cherry-tree-blossom-in-kyoto. **F** (CSV and source notes downloaded)
- Christidis N., Aono Y., Stott P.A. 2022. Human influence increases the likelihood of extremely early cherry tree flowering in Kyoto. Environmental Research Letters 17:054051. DOI 10.1088/1748-9326/ac6bb4. **A**
- Primack R.B., Higuchi H., Miller-Rushing A.J. 2009. The impact of climate change on cherry trees and other species in Japan. Biological Conservation 142:1943–1949. DOI 10.1016/j.biocon.2009.03.016. **M** (not used for numbers)
- Doi H., Higuchi H., Kobori H., Lee S., Primack R.B. 2021. Declining phenology observations by the Japan Meteorological Agency. Nature Ecology & Evolution 5:886–887. DOI 10.1038/s41559-021-01459-3. **M**; numbers from the Primack lab note, https://primacklab.blogspot.com/2021/07/declining-phenology-observations-in.html, **F**
- Sparks T.H., Carey P.D. 1995. The responses of species to climate over two centuries: an analysis of the Marsham phenological record, 1736–1947. Journal of Ecology 83:321. DOI 10.2307/2261570. **A**
- Labbé T., Pfister C., Brönnimann S., Rousseau D., Franke J., Bois B. 2019. The longest homogeneous series of grape harvest dates, Beaune 1354–2018, and its significance for the understanding of past and present climate. Climate of the Past 15:1485–1501. DOI 10.5194/cp-15-1485-2019. **A**
- nippon.com. Japan's 72 microseasons. https://www.nippon.com/en/features/h00124/. **F** (a magazine article, not a scholarly source)
- Japan Meteorological Agency, Kyoto observatory seasonal observations (first frost normal 24 November; end of visual frost and ice observation). https://www.data.jma.go.jp/kyoto/2_data/kisetsu/index.html. **F**

Datasets and agency pages
- Templ B. et al. 2018. Pan European Phenological database (PEP725): a single point of access for European data. International Journal of Biometeorology 62:1109–1113. DOI 10.1007/s00484-018-1512-8. **A**
- Kaspar F., Zimmermann K., Polte-Rudolf C. 2014. An overview of the phenological observation network and the phenological database of Germany's national meteorological service (Deutscher Wetterdienst). Advances in Science and Research 11:93–99. DOI 10.5194/asr-11-93-2014. **A**
- Übel M. (Deutscher Wetterdienst) 2023. Phänologie im Klimawandel, Teil 1: Verschiebung der phänologischen Jahreszeiten. Thema des Tages, 19 March 2023, as republished at https://www.wetterdienst.de/Deutschlandwetter/Thema_des_Tages/5364/phaenologie-im-klimawandel-teil-1-verschiebung-der-phaenologischen-jahreszeiten. **F**
- Umweltbundesamt 2026. Phenology indicator page (growing season, indicator plants), last updated 10 June 2026. https://www.umweltbundesamt.de/node/12100. **F**
- Deutscher Wetterdienst open data, phenology. https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/ and station list https://opendata.dwd.de/climate_environment/CDC/help/PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt. **F**
- Tian F. et al. 2021. Calibrating vegetation phenology from Sentinel-2 using eddy covariance, PhenoCam, and PEP725 networks across Europe. Remote Sensing of Environment 260:112456. DOI 10.1016/j.rse.2021.112456. **A**
- Seyednasrollah B. et al. 2019. Tracking vegetation phenology across diverse biomes using Version 2.0 of the PhenoCam Dataset. Scientific Data 6. DOI 10.1038/s41597-019-0229-9. **A**
- PEP725 home page http://www.pep725.eu/ **F**; USA-NPN data page https://www.usanpn.org/data **F**; GBIF API documentation https://techdocs.gbif.org/en/openapi/ **F**; PhenoCam https://phenocam.nau.edu/webcam/ and https://phenocam.nau.edu/api/ **F**; Nature's Calendar https://naturescalendar.woodlandtrust.org.uk/analysis/ **F**; JMA https://www.data.jma.go.jp/sakura/data/index.html **F**; NASA catalogue records https://cmr.earthdata.nasa.gov/search/collections.json?short_name=MCD12Q2 and `?short_name=VNP22Q2` **F**; iNaturalist https://api.inaturalist.org/v1/docs/ and eBird https://documenter.getpostman.com/view/664302/S1ENwy59 (titles only readable); Copernicus HR-VPP https://land.copernicus.eu/en/products/vegetation/high-resolution-vegetation-phenology-and-productivity (HTTP 503, **S**); USGS documentation of USA-NPN observational data https://pubs.usgs.gov/publication/ofr20181060 (**S**).

[templ2018]: https://doi.org/10.1007/s00484-018-1512-8
[pep725]: http://www.pep725.eu/
[dwdtdt]: https://www.wetterdienst.de/Deutschlandwetter/Thema_des_Tages/5364/phaenologie-im-klimawandel-teil-1-verschiebung-der-phaenologischen-jahreszeiten
[kaspar2014]: https://doi.org/10.5194/asr-11-93-2014
[dwdopen]: https://opendata.dwd.de/climate_environment/CDC/observations_germany/phenology/
[dwdstations]: https://opendata.dwd.de/climate_environment/CDC/help/PH_Beschreibung_Phaenologie_Stationen_Jahresmelder.txt
[usgsnpn]: https://pubs.usgs.gov/publication/ofr20181060
[usanpn]: https://www.usanpn.org/data
[gbifapi]: https://techdocs.gbif.org/en/openapi/
[inatapi]: https://api.inaturalist.org/v1/docs/
[ebirdapi]: https://documenter.getpostman.com/view/664302/S1ENwy59
[cmrmodis]: https://cmr.earthdata.nasa.gov/search/collections.json?short_name=MCD12Q2
[cmrviirs]: https://cmr.earthdata.nasa.gov/search/collections.json?short_name=VNP22Q2
[tian2021]: https://doi.org/10.1016/j.rse.2021.112456
[seyed2019]: https://doi.org/10.1038/s41597-019-0229-9
[phenocam]: https://phenocam.nau.edu/webcam/
[phenocamapi]: https://phenocam.nau.edu/api/
[naturescal]: https://naturescalendar.woodlandtrust.org.uk/analysis/
[primackblog]: https://primacklab.blogspot.com/2021/07/declining-phenology-observations-in.html
[doi2021]: https://doi.org/10.1038/s41559-021-01459-3
[jmasakura]: https://www.data.jma.go.jp/sakura/data/index.html
[jmakyoto]: https://www.data.jma.go.jp/kyoto/2_data/kisetsu/index.html
[aono2008]: https://doi.org/10.1002/joc.1594
[owidkyoto]: https://ourworldindata.org/grapher/date-of-the-peak-cherry-tree-blossom-in-kyoto
[uba]: https://www.umweltbundesamt.de/node/12100
[ipcc2]: https://www.ipcc.ch/report/ar6/wg2/downloads/report/IPCC_AR6_WGII_Chapter02.pdf
[menzel2006]: https://doi.org/10.1111/j.1365-2486.2006.01193.x
[menzel2020]: https://doi.org/10.1111/gcb.15000
[thackeray2016]: https://doi.org/10.1038/nature18608
[cohen2018]: https://doi.org/10.1038/s41558-018-0067-3
[cohenpre]: https://www.biorxiv.org/content/10.1101/164806v1.full
[kharouba2018]: https://doi.org/10.1073/pnas.1714511115
[kharoubapmc]: https://pmc.ncbi.nlm.nih.gov/articles/PMC5960279
[samplonius2021]: https://doi.org/10.1038/s41559-020-01357-0
[renner2018]: https://doi.org/10.1146/annurev-ecolsys-110617-062535
[kharouba2020]: https://doi.org/10.1038/s41558-020-0752-x
[kharouba2023]: https://doi.org/10.1111/ele.14185
[visser2019]: https://doi.org/10.1038/s41559-019-0880-8
[iler2021]: https://doi.org/10.1146/annurev-ecolsys-011921-032939
[radchuk2019]: https://doi.org/10.1038/s41467-019-10924-4
[cushing1990]: https://doi.org/10.1016/S0065-2881(08)60202-3
[wolkovich2012]: https://doi.org/10.1038/nature11014
[vitasse2021]: https://doi.org/10.1111/brv.12727
[vitasse2022]: https://doi.org/10.1038/s41558-022-01283-y
[wslnews]: https://www.waldwissen.net/en/forest-ecology/forest-plants/plant-ecology/trees-bloom-and-budbreak-earlier-and-earlier
[buntgen2022]: https://doi.org/10.1098/rspb.2021.2456
[fu2015]: https://doi.org/10.1038/nature15402
[fu2019]: https://doi.org/10.1111/gcb.14633
[laube2014]: https://doi.org/10.1111/gcb.12360
[zohner2016]: https://doi.org/10.1038/nclimate3138
[korner2010]: https://doi.org/10.1126/science.1186473
[vitasse2017]: https://doi.org/10.1073/pnas.1717342115
[yu2010]: https://doi.org/10.1073/pnas.1012490107
[chen2011]: https://doi.org/10.1073/pnas.1100091108
[luedeling2011]: https://doi.org/10.1371/journal.pone.0020155
[luedeling2009ca]: https://doi.org/10.1371/journal.pone.0006166
[luedeling2009de]: https://doi.org/10.1007/s10341-009-0085-4
[luedeling2012]: https://doi.org/10.1016/j.scienta.2012.07.011
[legave2013]: https://doi.org/10.1007/s00484-012-0551-9
[estrella2007]: https://doi.org/10.1111/j.1365-2486.2007.01374.x
[chmielewski2001]: https://doi.org/10.1016/S0168-1923(01)00233-7
[chmielewski2004]: https://doi.org/10.1016/S0168-1923(03)00161-8
[lian2020]: https://doi.org/10.1126/sciadv.aax0255
[bartomeus2011]: https://doi.org/10.1073/pnas.1115559108
[kudo2013]: https://doi.org/10.1890/12-2003.1
[kudo2019]: https://doi.org/10.1098/rspb.2019.0573
[schenk2018]: https://doi.org/10.1111/1365-2656.12694
[kehrberger2019]: https://doi.org/10.1371/journal.pone.0218824
[freimuth2022]: https://doi.org/10.1098/rspb.2021.2142
[duchenne2020]: https://doi.org/10.1038/s41559-019-1062-4
[forrest2015]: https://doi.org/10.1111/oik.01386
[hegland2009]: https://doi.org/10.1111/j.1461-0248.2008.01269.x
[thomson2010]: https://doi.org/10.1098/rstb.2010.0115
[pyke2016]: https://doi.org/10.1002/ecs2.1267
[visser1998]: https://doi.org/10.1098/rspb.1998.0514
[visser2001]: https://doi.org/10.1098/rspb.2000.1363
[both2001]: https://doi.org/10.1038/35077063
[both2006]: https://doi.org/10.1038/nature04539
[both2009]: https://doi.org/10.1098/rspb.2009.1525
[reed2013sci]: https://doi.org/10.1126/science.1232870
[reed2013jae]: https://doi.org/10.1111/j.1365-2656.2012.02020.x
[charmantier2008]: https://doi.org/10.1126/science.1157174
[burgess2018]: https://doi.org/10.1038/s41559-018-0543-1
[franks2018]: https://doi.org/10.1111/gcb.13960
[saino2011]: https://doi.org/10.1098/rspb.2010.1778
[saino2003]: https://doi.org/10.1046/j.1461-0248.2003.00553.x
[moller2008]: https://doi.org/10.1073/pnas.0803825105
[tottrup2012]: https://doi.org/10.1126/science.1227548
[haest2020]: https://doi.org/10.1073/pnas.1920448117
[ockendon2012]: https://doi.org/10.1080/00063657.2011.645798
[helm2019]: https://doi.org/10.1016/j.cub.2019.08.072
[samplonius2019]: https://doi.org/10.1016/j.cub.2018.11.063
[vanasch2013]: https://doi.org/10.1038/nclimate1717
[schaper2011]: https://doi.org/10.1242/jeb.059543
[lameris2018]: https://doi.org/10.1016/j.cub.2018.05.077
[mayor2017]: https://doi.org/10.1038/s41598-017-02045-z
[halupka2023]: https://doi.org/10.1073/pnas.2208389120
[zohner2020]: https://doi.org/10.1073/pnas.1920816117
[ma2019]: https://doi.org/10.1111/gcb.14479
[vitasse2018]: https://doi.org/10.1016/j.agrformet.2017.09.005
[vitasse2018b]: https://doi.org/10.1007/s10584-018-2234-y
[vautard2023]: https://doi.org/10.5194/nhess-23-1045-2023
[gu2008]: https://doi.org/10.1641/B580311
[munichre]: https://www.munichre.com/en/insights/natural-disaster-and-climate-change/spring-frost-losses-climate-change-2018.html
[zani2020]: https://doi.org/10.1126/science.abd8911
[zohner2023]: https://doi.org/10.1126/science.adf5098
[norby2021]: https://doi.org/10.1126/science.abg1438
[lu2022]: https://doi.org/10.1111/gcb.16104
[piao2008]: https://doi.org/10.1038/nature06444
[buermann2018]: https://doi.org/10.1038/s41586-018-0555-7
[gallinat2015]: https://doi.org/10.1016/j.tree.2015.01.004
[jonsson2009]: https://doi.org/10.1111/j.1365-2486.2008.01742.x
[jakoby2019]: https://doi.org/10.1111/gcb.14766
[baier2007]: https://doi.org/10.1016/j.foreco.2007.05.020
[hlasny2021]: https://doi.org/10.1007/s40725-021-00142-x
[thonfeld2022]: https://doi.org/10.3390/rs14030562
[gray2009]: https://doi.org/10.1155/2009/593232
[probst2023]: https://doi.org/10.1016/j.ttbdis.2023.102225
[dautel2008]: https://doi.org/10.1016/j.ijmm.2008.01.010
[medlock2013]: https://doi.org/10.1186/1756-3305-6-1
[jaenson2012]: https://doi.org/10.1186/1756-3305-5-8
[ziska2019]: https://doi.org/10.1016/S2542-5196(19)30015-4
[anderegg2021]: https://doi.org/10.1073/pnas.2013284118
[ziello2012]: https://doi.org/10.1371/journal.pone.0034076
[menzel2021]: https://doi.org/10.3389/falgy.2021.627863
[mills2013]: https://doi.org/10.1073/pnas.1222724110
[zimova2016]: https://doi.org/10.1111/ele.12568
[mills2018]: https://doi.org/10.1126/science.aan8097
[zimova2020]: https://doi.org/10.1098/rspb.2020.1786
[atmeh2018]: https://doi.org/10.1038/s41598-018-26057-5
[kennah2023]: https://doi.org/10.1002/ecy.3882
[plard2014]: https://doi.org/10.1371/journal.pbio.1001828
[post2008]: https://doi.org/10.1098/rstb.2007.2207
[kerby2013]: https://doi.org/10.1038/ncomms3514
[gustine2017]: https://doi.org/10.1371/journal.pone.0171807
[bogdziewicz2020]: https://doi.org/10.1038/s41477-020-0592-8
[bogdziewicz2021]: https://doi.org/10.1111/gcb.15560
[bogdziewicz2023]: https://doi.org/10.1111/gcb.16730
[foest2024]: https://doi.org/10.1111/gcb.17307
[hacketpain2021]: https://doi.org/10.1098/rstb.2020.0379
[nussbaumer2016]: https://doi.org/10.1016/j.foreco.2015.12.033
[reil2015]: https://doi.org/10.1371/journal.pone.0134124
[brugger2018]: https://doi.org/10.1007/s10493-018-0267-6
[bregnard2021]: https://doi.org/10.1186/s13071-021-05076-8
[christidis2022]: https://doi.org/10.1088/1748-9326/ac6bb4
[labbe2019]: https://doi.org/10.5194/cp-15-1485-2019
[sparks1995]: https://doi.org/10.2307/2261570
[nipponko]: https://www.nippon.com/en/features/h00124/
