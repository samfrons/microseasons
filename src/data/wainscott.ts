/**
 * Wainscott's 72 microseasons: the year of a farming hamlet on the south fork
 * of Long Island, New York, one entry per span of the traditional calendar.
 *
 * Written in December 2026 from the sheet the calendar maker gathers for a
 * place (scripts are in src/lib/almanac):
 *   - the usual weather of each span, means of 2016 to 2025 from NASA POWER,
 *     a model on a grid of about 50 km, with the length of the day;
 *   - the species people recorded within 9 miles on iNaturalist whose records
 *     bunch in part of the year, and the spans where they peak;
 *   - the public holidays;
 * and, beside it, what was recorded within 3 km of the Observatory's site
 * point in each span of the 2025–26 cycle (src/data/observatory/witnessed.json).
 *
 * `basis` says what each entry rests on. Where it says "local knowledge" the
 * entry rests on something the records cannot show (a harvest, a custom, a
 * bird's usual date) and has not been checked by anyone who lives there.
 * Figures are in °F and inches, as people in Wainscott give them. The model's
 * grid is coarse and half of it is sea, so its snow and frost figures describe
 * the region, not one field.
 *
 * Entries 2, 21, 42 and 51 are the four shown in exampleCalendar.ts, unchanged.
 */
import type { LocalSeason } from './berlin';

export const wainscottSeasons: LocalSeason[] = [
  { id: 1, name: 'The hardest frosts', line: 'Frost on seven nights in ten, the most of the year; cattails stand brown and broken at the pond edge.', basis: 'Frost on 72% of nights, the year’s most; cattails recorded within 3 km (Feb 2025)' },
  { id: 2, name: 'Snow lies on the potato fields', line: 'About five inches of snow lie on the fields, with frost on six nights in ten and highs near 39 °F.', basis: 'Snow lying 4.8 in; frost on 60% of nights; high 38.8 °F' },
  { id: 3, name: 'Tiger salamanders walk to the ponds', line: 'On wet nights eastern tiger salamanders cross snow and leaf litter to the ponds to breed; lows near 29 °F.', basis: 'Eastern Tiger Salamander recorded, peak; night low 28.9 °F' },
  { id: 4, name: 'The afternoons lengthen', line: 'Days reach ten and three-quarter hours and frost eases to one night in two, though about five inches of snow still lie.', basis: 'Daylight 10.7 h; frost on 52% of nights; snow lying 4.8 in' },
  { id: 5, name: 'Nights ease to freezing', line: 'Night lows climb to about 33 °F and frost comes on four nights in ten; three and a half inches of snow remain.', basis: 'Night low 32.7 °F; frost on 42% of nights; snow lying 3.5 in' },
  { id: 6, name: 'Frost comes back with March', line: 'Colder again: frost on more than half the nights, highs near 42 °F and close to an inch of rain or wet snow.', basis: 'Frost on 56% of nights, up from 42%; rain 0.87 in; high 41.5 °F' },
  { id: 7, name: 'Skunk cabbage pushes through the mud', line: 'Mottled purple hoods of skunk cabbage rise in the wet woods before anything else is green; highs near 44 °F.', basis: 'Eastern Skunk Cabbage recorded, spans 7–13; also within 3 km (Mar 2025); high 43.9 °F' },
  { id: 8, name: 'Wood frogs clack in the pools', line: 'Wood frogs call like quacking ducks from the woodland pools, and spotted salamanders gather in the same water.', basis: 'Wood Frog and Spotted Salamander recorded, peak' },
  { id: 9, name: 'Ospreys return to the nest poles', line: 'The ospreys come back from the south to their platforms by the ponds and bays; frost still on four nights in ten.', basis: 'Local knowledge: ospreys return in mid-March; Osprey recorded; frost on 42% of nights' },
  { id: 10, name: 'Peepers ring at dusk', line: 'Spring peepers shrill from every wet hollow at nightfall; day and night are equal at twelve hours.', basis: 'Spring Peeper recorded, peak; daylight 12.1 h' },
  { id: 11, name: 'The last snow leaves the fields', line: 'Snow thins to under an inch, nights stay near 37 °F and frost comes on fewer than two nights in ten.', basis: 'Snow lying 0.6 in, down from 2 in; frost on 18% of nights; night low 37 °F' },
  { id: 12, name: 'Rain falls every other day', line: 'An inch of rain in five days, on more days than not; red deadnettle starts to flower in the bare ground.', basis: 'Rain 1.01 in on 54% of days; red deadnettle recorded from this span' },
  { id: 13, name: 'Plovers come back to the beach', line: 'Piping plovers return to the ocean beach and string fences go up around their nesting ground; highs near 50 °F.', basis: 'Local knowledge: piping plovers return and nesting areas are fenced in early April; high 49.8 °F' },
  { id: 14, name: 'Garlic mustard greens the roadside', line: 'The warmest jump of spring, three degrees in a week; garlic mustard is up along every lane and hedge.', basis: 'garlic mustard recorded from this span; mean 47.5 °F, up from 44.2 °F' },
  { id: 15, name: 'The last frost is past', line: 'In the usual year the frost is over; red deadnettle colours the field margins purple and highs reach 54 °F.', basis: 'No frost nights in the ten-year means from this span; red deadnettle recorded, peak; high 53.6 °F' },
  { id: 16, name: 'Shadbush whitens the wood edge', line: 'Shadbush flowers white against the still-bare oaks; the snow is gone and days are nearly thirteen and a half hours.', basis: 'Local knowledge: shadbush in flower in late April; snow lying 0.1 in; daylight 13.4 h' },
  { id: 17, name: 'Potatoes go into the ground', line: 'Planters work the long fields while the soil is cool and damp; highs near 55 °F, rain on four days in ten.', basis: 'Local knowledge: potato planting; high 55.4 °F; rain on 44% of days' },
  { id: 18, name: 'Dandelions open on the verges', line: 'Dandelions flower along the lanes and the groundhogs are out feeding; days are nearly fourteen hours long.', basis: 'Dandelions and Groundhog recorded within 3 km (May 2025); daylight 13.8 h' },
  { id: 19, name: 'Oaks come into leaf', line: 'The oak woods north of the highway turn from grey to pale green; nearly an inch of rain, highs near 58 °F.', basis: 'Local knowledge: oaks leaf out in early May; rain 0.93 in; high 57.9 °F' },
  { id: 20, name: 'Orioles whistle from the treetops', line: 'Baltimore orioles arrive overnight, orange in the new leaves; a drier week with highs near 60 °F.', basis: 'Baltimore Oriole recorded, peak; rain 0.54 in; high 59.9 °F' },
  { id: 21, name: 'Horseshoe crabs come ashore to spawn', line: 'Horseshoe crabs crawl up the bay beaches at high tide to spawn; highs near 63 °F, rain on about a third of days.', basis: 'Local knowledge: horseshoe crabs spawn on the bay beaches in May; high 62.8 °F; rain on 32% of days' },
  { id: 22, name: 'The summer houses open', line: 'Memorial Day weekend: shutters come off, the farm stands set out their first tables and the lanes fill with cars.', basis: 'Memorial Day, 25 May; local knowledge: the summer season opens; high 64.2 °F' },
  { id: 23, name: 'Fog comes in off the ocean', line: 'Warm air over cold water: fog drifts across the fields from the beach, and rain falls on four days in ten.', basis: 'Humidity 87%, the year’s highest; rain 0.93 in on 44% of days; local knowledge: spring sea fog' },
  { id: 24, name: 'Beach roses bloom on the dunes', line: 'Rugosa roses open pink and white along the beach paths; highs reach 68 °F and the day is almost fifteen hours long.', basis: 'rugosa rose recorded; local knowledge: in flower from early June; high 67.8 °F; daylight 14.8 h' },
  { id: 25, name: 'Strawberries ripen in the rows', line: 'A dry week, a third of an inch of rain, and the first strawberries are picked at the farms; highs near 69 °F.', basis: 'Local knowledge: strawberry picking in June; rain 0.36 in; high 69.4 °F' },
  { id: 26, name: 'Moths crowd the porch light', line: 'Owlets and leafroller moths gather at lit windows on mild nights near 60 °F.', basis: 'Morbid Owlet and Gray Archips Moth recorded, peak; night low 59.9 °F' },
  { id: 27, name: 'Potato fields come into flower', line: 'The potato rows close over and flower white and lilac to the horizon; highs reach 72 °F.', basis: 'Local knowledge: potatoes in flower in late June; high 72 °F' },
  { id: 28, name: 'The longest light', line: 'The sun is up for nearly fifteen hours and the evenings stay bright past eight; highs reach the mid-70s.', basis: 'Longest days, 14.9 h of daylight; high 75.2 °F' },
  { id: 29, name: 'Fireflies rise from the grass', line: 'At dusk fireflies lift out of the uncut field edges; nights stay near 67 °F and rain falls on half the days.', basis: 'Local knowledge: fireflies from late June; Common Eastern Firefly recorded within 3 km (Jul 2025); night low 66.7 °F; rain on 48% of days' },
  { id: 30, name: 'The Fourth fills the beach', line: 'Independence Day: flags on the porches and the beach lots full by mid-morning; highs near 78 °F.', basis: 'Independence Day; local knowledge; high 78.3 °F' },
  { id: 31, name: 'First sweet corn at the stands', line: 'The first local corn is picked and sold the same morning; nearly an inch of rain, nights near 69 °F.', basis: 'Local knowledge: sweet corn from mid-July; rain 0.96 in; night low 69.1 °F' },
  { id: 32, name: 'Young ospreys try their wings', line: 'The young ospreys stand on the nest rim, flapping, and make their first flights over the pond; highs near 80 °F.', basis: 'Local knowledge: ospreys fledge in mid-July; Osprey recorded; high 79.9 °F' },
  { id: 33, name: 'The warmest days', line: 'The top of the year: highs near 81 °F, nights that stay above 70, and the odd day reaching 86.', basis: 'Warmest span: mean 76.1 °F, high 80.8 °F, night low 71.2 °F; 8% of days reach 86 °F' },
  { id: 34, name: 'Milkweed scents the roadside', line: 'Common milkweed is in flower along the field roads, heavy with bees and the first monarchs; highs near 80 °F.', basis: 'common milkweed recorded within 3 km (late Jul 2025); Monarch recorded; high 80.2 °F' },
  { id: 35, name: 'Blue vervain flowers in the wet meadow', line: 'Spikes of blue vervain stand in the damp ground with St John’s wort and horsenettle; rain on half the days.', basis: 'blue vervain, Common St. John’s Wort and Carolina horsenettle recorded within 3 km (Jul–Aug 2025); rain on 48% of days' },
  { id: 36, name: 'Dark swallowtails along the wood edge', line: 'Spicebush swallowtails beat along the hedges and wood edges in the heat; highs hold near 80 °F.', basis: 'Spicebush Swallowtail recorded, spans 35–38; high 79.7 °F' },
  { id: 37, name: 'Egrets stand in the pond shallows', line: 'Great egrets wade the warm shallows, white against the reeds; days are down to under fourteen hours.', basis: 'Great Egret recorded within 3 km (Aug 2025); daylight 13.8 h' },
  { id: 38, name: 'Rose mallows open by the pond', line: 'Swamp rose mallow lifts its wide pink flowers at the pond margins; rain on half the days, highs near 80 °F.', basis: 'swamp rose mallow recorded, peak; rain on 50% of days; high 80.2 °F' },
  { id: 39, name: 'The heavy rains of late summer', line: 'The wettest days of the year: an inch and a quarter of rain, falling on more days than not.', basis: 'Wettest span: 1.26 in, rain on 56% of days' },
  { id: 40, name: 'Sandpipers run the tide line', line: 'Sanderlings, turnstones and red knots on their way south feed at the wave edge; the air turns dry and clear.', basis: 'Sanderling, Ruddy Turnstone and Red Knot recorded within 3 km (Aug 2025); humidity 75%, the year’s lowest; rain on 24% of days' },
  { id: 41, name: 'Beach plums ripen in the dunes', line: 'Beach plums turn purple in the dune thickets and are picked for jelly; highs near 77 °F.', basis: 'Local knowledge: beach plums ripen at the end of August; high 77.2 °F' },
  { id: 42, name: 'Summer people drive home', line: 'Labor Day ends the summer: the summer people leave, the roads empty, and highs ease into the mid-70s.', basis: 'Labor Day, 7 September; local knowledge; high 76.5 °F' },
  { id: 43, name: 'Tree swallows swirl over the dunes', line: 'Tree swallows gather in thousands over the dunes and bayberry before going south; highs near 75 °F.', basis: 'Local knowledge: tree swallows flock on the south shore in September; high 75.4 °F' },
  { id: 44, name: 'Potato diggers raise the dust', line: 'The driest days of the year, under a fifth of an inch of rain: harvesters lift the potatoes and dust hangs over the fields.', basis: 'Driest span: 0.17 in, rain on 16% of days; local knowledge: potato harvest' },
  { id: 45, name: 'Monarchs follow the shore', line: 'Monarchs drift down the line of the dunes on their way south; day and night are equal again at twelve hours.', basis: 'Monarch recorded; local knowledge: coastal migration in late September; daylight 12.0 h' },
  { id: 46, name: 'Cooper’s hawks hunt the hedgerows', line: 'Migrating Cooper’s hawks slip low along the hedges after small birds; the wind picks up and highs fall to 72 °F.', basis: 'Cooper’s Hawk recorded, peak; wind 8.1 mph, up from 6.7; high 72.1 °F' },
  { id: 47, name: 'Katydids call on the last mild nights', line: 'Katydids still tick from the trees after dark, on nights near 60 °F; the days cool three degrees in a week.', basis: 'Lesser Anglewing recorded, spans 47–53; night low 59.5 °F; mean 64.2 °F, down from 67.1 °F' },
  { id: 48, name: 'Groundsel bush turns silver', line: 'Along the marsh edges the groundsel bushes cover themselves in white down; days are dry and near 70 °F.', basis: 'groundsel tree recorded, peak; rain 0.38 in; high 69.8 °F' },
  { id: 49, name: 'Goldenrod and asters hold the roadsides', line: 'Tall goldenrod and wild asters are the last flowers standing; highs slip to 66 °F and the wind freshens.', basis: 'tall goldenrod, American asters and sweet everlasting recorded within 3 km (Oct 2025); high 66.2 °F; wind 9.4 mph' },
  { id: 50, name: 'Pumpkins pile up at the farm stands', line: 'Pumpkins are stacked along the highway and the weekend traffic comes back for them; highs near 65 °F.', basis: 'Local knowledge: pumpkin season at the farm stands; high 64.8 °F' },
  { id: 51, name: 'Tupelos and maples turn scarlet', line: 'Tupelos and red maples turn scarlet around the ponds; days reach 65 °F and daylight is under eleven hours.', basis: 'Local knowledge: tupelo and red maple colour; red maple recorded within 3 km; high 64.8 °F; daylight 10.7 h' },
  { id: 52, name: 'The autumn rains come', line: 'After a dry week, an inch and a quarter of rain in five days; nights near 52 °F.', basis: 'Rain 1.2 in, up from 0.33 in; night low 52 °F' },
  { id: 53, name: 'Oaks turn last', line: 'The oaks colour after everything else, russet and dull red, through another inch and a quarter of rain.', basis: 'Local knowledge: oaks colour at the end of October; scarlet oak recorded within 3 km (Nov 2025); rain 1.25 in' },
  { id: 54, name: 'Scallop boats work the bays', line: 'Bay scallop season opens and the baymen drag the eelgrass shallows; a dry week with highs near 59 °F.', basis: 'Local knowledge: bay scallop season opens on the first Monday of November; Atlantic Bay Scallop recorded; rain 0.23 in; high 58.6 °F' },
  { id: 55, name: 'Dark comes before five', line: 'The clocks have gone back and the sun sets before five; under ten hours of daylight and the first touch of frost.', basis: 'Daylight 9.9 h; first frost nights, 6%; local knowledge: clocks go back on the first Sunday of November' },
  { id: 56, name: 'Red-tailed hawks watch the bare fields', line: 'With the crops off, red-tailed hawks sit over the stubble; the air drops five degrees, to highs near 52 °F.', basis: 'Red-tailed Hawk recorded, peak; mean 46.8 °F, down from 51.4 °F; high 52.2 °F' },
  { id: 57, name: 'Reed plumes blow at the pond edge', line: 'The tall reeds round the ponds carry their feathery plumes in a steady wind of ten miles an hour.', basis: 'common reed recorded, spans 53–59; wind 10.1 mph' },
  { id: 58, name: 'Thanksgiving fills the houses again', line: 'Thanksgiving: cars return for the long weekend and wild turkeys walk the lanes untroubled; highs near 50 °F.', basis: 'Thanksgiving Day, 26 November; Wild Turkey recorded all year; high 50.2 °F' },
  { id: 59, name: 'Snow geese come down on the fields', line: 'Snow geese drop onto the cut fields, with mallards on the pond; nights near 38 °F.', basis: 'Snow Goose and Mallard recorded within 3 km (Nov 2025); night low 38.5 °F' },
  { id: 60, name: 'Wood ducks shelter on the ponds', line: 'Wood ducks keep to the wooded pond edges; the first snow may lie, an inch or two in the usual year.', basis: 'Wood Duck recorded, peak; snow lying 1.8 in' },
  { id: 61, name: 'Frost returns to the fields', line: 'Frost on one night in three now, highs near 44 °F and nearly an inch of rain or snow.', basis: 'Frost on 32% of nights, up from 12%; high 44.4 °F; rain 0.89 in' },
  { id: 62, name: 'Bald eagles patrol the ponds', line: 'Bald eagles hunt over the ponds where the ducks have gathered; frost on half the nights.', basis: 'Bald Eagle recorded, peak; frost on 48% of nights' },
  { id: 63, name: 'The shortest days', line: 'Nine hours of daylight; the sun sets over the fields before half past four.', basis: 'Shortest days, 9.1 h of daylight' },
  { id: 64, name: 'Lights in the windows at Christmas', line: 'Christmas: houses dark since autumn are lit for a week, and downy woodpeckers tap in the bare hedgerows.', basis: 'Christmas Day; Downy Woodpecker recorded, spans 59–65; local knowledge' },
  { id: 65, name: 'Long-tailed ducks ride the surf', line: 'Rafts of long-tailed ducks sit beyond the breakers; rain or wet snow on four days in ten.', basis: 'Long-tailed Duck recorded, peak; rain on 40% of days' },
  { id: 66, name: 'Whelk shells line the winter beach', line: 'New Year walkers find knobbed whelks and slipper shells along the wrack line; highs near 42 °F.', basis: 'Knobbed Whelk and Common Atlantic Slippersnail recorded, peak; New Year’s Day; high 42.1 °F' },
  { id: 67, name: 'The wind turns bitter', line: 'The sharpest drop of the year: five degrees colder in a week, the strongest winds, frost on six nights in ten.', basis: 'Fastest cooling: mean 32.9 °F, down from 37.9 °F; wind 11.2 mph, the year’s highest; frost on 62% of nights' },
  { id: 68, name: 'Herring gulls work the tide line', line: 'A brief thaw, four degrees milder; herring gulls pick over the beach for whatever the surf has thrown up.', basis: 'American Herring Gull recorded, spans 66–71; mean 36.7 °F, up from 32.9 °F' },
  { id: 69, name: 'Scallop shells on the bay beach', line: 'Emptied bay scallop shells lie in drifts along the bay shore; frost on six nights in ten.', basis: 'Atlantic Bay Scallop recorded, peak; frost on 64% of nights' },
  { id: 70, name: 'The coldest days', line: 'The bottom of the year: lows near 27 °F, highs barely 37, and close to six inches of snow lying.', basis: 'Coldest span: mean 32.4 °F, night low 27.3 °F, high 37.2 °F; snow lying 5.7 in, the year’s deepest' },
  { id: 71, name: 'The light begins to stretch', line: 'Daylight is back to nine and three-quarter hours, over half an hour more than at the solstice, though five inches of snow still lie.', basis: 'Daylight 9.7 h, against 9.1 h at the shortest; snow lying 5.1 in' },
  { id: 72, name: 'Geese fly out at first light', line: 'Canada geese leave the ponds in long lines each morning to feed on the fields; frost on six nights in ten.', basis: 'Canada Goose recorded, spans 72–5; frost on 62% of nights' },
];
