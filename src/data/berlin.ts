/**
 * Berlin's 72 microseasons: a reading of Tempelhofer Feld written for this
 * site, one line per span of the traditional calendar, in the manner of the
 * Japanese names. Each rests on what was recorded within 3 km of the site in
 * those days of the 2025–26 cycle (iNaturalist sightings) or on the modelled
 * weather for them (ERA5-Land). `basis` says which, so a reader can check it.
 * This is interpretation: one year at one place, not a rule for every year.
 */
export interface LocalSeason {
  id: number;
  name: string;
  line: string;
  basis: string;
}

export const berlinSeasons: LocalSeason[] = [
  { id: 1, name: 'Rooks hold the empty field', line: 'The airfield lies bare and the rooks walk it in pairs, turning the frozen turf.', basis: 'Rook recorded; mean 1.5 °C' },
  { id: 2, name: 'Moss greens the cold wall', line: 'Snow comes and goes; on the old brick the star moss stays green through it.', basis: 'Star moss, wall screw-moss recorded; 4.8 cm snow' },
  { id: 3, name: 'The hard frost', line: 'Twelve below at night. Long-tailed tits move in small bands through the bare hedges.', basis: 'Long-tailed tit recorded; low −12 °C' },
  { id: 4, name: 'Cranes pass over', line: 'Still freezing at night, but the first cranes go over, calling, on their way north.', basis: 'Common crane recorded; low −13 °C' },
  { id: 5, name: 'Crocuses open in the rain', line: 'The ground thaws and yellow crocuses open along the edges of the lawns.', basis: 'Yellow crocus recorded; 13.6 mm rain, soil 5 °C' },
  { id: 6, name: 'The firebugs wake', line: 'Red-and-black firebugs crowd the sunny foot of the trees.', basis: 'European firebug recorded; soil 4 °C' },
  { id: 7, name: 'Skylarks rise over the runway', line: 'The first warm days. Orchard bees come out and the skylarks sing high over the grass.', basis: 'Orchard bee, skylark recorded; 45 species' },
  { id: 8, name: 'Brimstones in the sun', line: 'The first yellow butterflies of the year, and red deadnettle in flower at the path edge.', basis: 'Brimstone, red deadnettle recorded' },
  { id: 9, name: 'Willow catkins hum', line: 'Goat willow in catkin, loud with bees and hoverflies on a cold bright week.', basis: 'Goat willow, orchard bee, hoverfly recorded; low −3.6 °C' },
  { id: 10, name: 'Blackbirds sing at dusk', line: 'Ten degrees at last. Blackbirds take up their evening song from the rooftops.', basis: 'Blackbird recorded; mean 9.3 °C' },
  { id: 11, name: 'Flower bees at the speedwell', line: 'Hairy-footed flower bees dart between the first small flowers of the lawn.', basis: 'Hairy-footed flower bee, speedwell recorded' },
  { id: 12, name: 'Peacocks open their wings', line: 'Peacock butterflies bask on warm paving; a woodpecker drums in the old trees.', basis: 'Peacock butterfly, great spotted woodpecker recorded' },
  { id: 13, name: 'Blue squill under the trees', line: 'Siberian squill and celandine carpet the ground before the leaves close over.', basis: 'Siberian squill, lesser celandine recorded; 40 species' },
  { id: 14, name: 'Carder bees out', line: 'Soil warms past fourteen degrees and the carder bees are out in numbers.', basis: 'Common carder bee, tawny mining bee recorded; soil 14 °C' },
  { id: 15, name: 'Norway maples flower', line: 'Lime-green maple flowers light the streets before the leaves.', basis: 'Norway maple recorded; mean 15.6 °C' },
  { id: 16, name: 'Ladybirds climb the nettles', line: 'Spring rain, then seven-spot ladybirds on every warm stem.', basis: 'Seven-spot ladybird recorded; 9.7 mm rain' },
  { id: 17, name: 'Everyone is looking', line: 'The week the city goes out to count: more than four hundred kinds recorded around the field.', basis: '433 species recorded, the year’s peak' },
  { id: 18, name: 'Redstarts return', line: 'Common redstarts back on the fences; starlings feed young in the old hangars.', basis: 'Common redstart, starling recorded' },
  { id: 19, name: 'Nightingales in the dark', line: 'A cold snap, but the nightingales sing all night in the thickets.', basis: 'Common nightingale recorded; mean 11.4 °C' },
  { id: 20, name: 'Wall barley at the kerb', line: 'Weeds of the pavement come into their own: barley grass, celandine, nettle.', basis: 'Wall barley, greater celandine recorded; 152 species' },
  { id: 21, name: 'Tree-of-heaven unfolds', line: 'The tough city tree puts out its long leaves in every crack and corner.', basis: 'Tree-of-heaven recorded' },
  { id: 22, name: 'Common blues over the meadow', line: 'Small blue butterflies over the clover as the field grass lengthens.', basis: 'Common blue recorded' },
  { id: 23, name: 'Dog-roses open', line: 'Warm rain, and pale dog-roses along the fence line.', basis: 'Dog-rose, sainfoin recorded; 10.8 mm rain' },
  { id: 24, name: 'Beewolves hunt', line: 'The first truly warm week. Beewolves dig in the dry sand by the runway.', basis: 'European beewolf recorded; mean 19.7 °C' },
  { id: 25, name: 'Heavy June rain', line: 'Twenty millimetres in five days; St John’s wort and fleabane flower through it.', basis: '21.9 mm rain; St John’s wort recorded' },
  { id: 26, name: 'Mallow on the waste ground', line: 'Twenty degrees. Mallow, goosefoot and knotweed take the untended corners.', basis: 'Common mallow, lambsquarters recorded; mean 20.0 °C' },
  { id: 27, name: 'Coppers in the long grass', line: 'Purple-shot coppers flicker low over the dry meadow.', basis: 'Purple-shot copper recorded; 0.3 mm rain' },
  { id: 28, name: 'Midsummer storms', line: 'The longest days end in downpours: twenty-four millimetres in five days.', basis: '24.3 mm rain; mean 22.1 °C' },
  { id: 29, name: 'Hawkmoths at the mullein', line: 'Hummingbird hawkmoths hover at the orange mullein in the heat.', basis: 'Hummingbird hawkmoth, orange mullein recorded' },
  { id: 30, name: 'Grasshoppers in the heat', line: 'The hottest week. Meadow grasshoppers chirr and the soil passes twenty-six degrees.', basis: 'Meadow grasshopper recorded; soil 26.5 °C' },
  { id: 31, name: 'Goldfinches on the thistles', line: 'Cooler rain; goldfinches work the seed heads along the paths.', basis: 'Goldfinch recorded; 23.5 mm rain' },
  { id: 32, name: 'The great July rain', line: 'Fifty millimetres, the wettest five days of the year. Herons stand in the puddles.', basis: '51.2 mm rain, the year’s most; grey heron recorded' },
  { id: 33, name: 'Puffballs swell', line: 'After the rain, giant puffballs rise in the grass like dropped stones.', basis: 'Giant puffball recorded; 46.4 mm rain' },
  { id: 34, name: 'Viper’s-bugloss turns the verge blue', line: 'Restharrow and bugloss on the dry edges, red-tailed bumblebees in both.', basis: 'Viper’s-bugloss, restharrow recorded' },
  { id: 35, name: 'Orb webs in the chicory', line: 'Cross spiders hang their wheels between the blue chicory stems.', basis: 'Cross orbweaver, chicory recorded' },
  { id: 36, name: 'Flycatchers on the move', line: 'Spotted flycatchers pass through; cormorants fly over toward the lakes.', basis: 'Spotted flycatcher, cormorant recorded' },
  { id: 37, name: 'Squirrels in the trees', line: 'A dry week. Red squirrels busy in the trees at the field’s edge.', basis: 'Red squirrel recorded; 0 mm rain' },
  { id: 38, name: 'Mantises in the dry grass', line: 'Late heat. Green mantises wait in the bleached grass.', basis: 'European mantis recorded; mean 23.1 °C' },
  { id: 39, name: 'Thorn-apple flowers', line: 'Jimsonweed opens white trumpets on the bare ground.', basis: 'Jimsonweed recorded' },
  { id: 40, name: 'First cool nights', line: 'Nights drop under nine degrees; hawthorn berries redden.', basis: 'Hawthorn recorded; low 8.8 °C' },
  { id: 41, name: 'Brown argus over the clover', line: 'A last warm spell for the small butterflies of the meadow.', basis: 'Brown argus, common blue recorded; mean 19.2 °C' },
  { id: 42, name: 'Yarrow in seed', line: 'September rain; yarrow and hoary alyssum go to seed.', basis: 'Yarrow, hoary alyssum recorded; 18 mm rain' },
  { id: 43, name: 'Robins sing again', line: 'Wet days. The robin’s thin autumn song starts up in the hedges.', basis: 'European robin recorded; 22 mm rain' },
  { id: 44, name: 'Toadflax at the fence', line: 'Yellow toadflax and catmint, the last colour on the field edge.', basis: 'Common toadflax, catmint recorded' },
  { id: 45, name: 'Ladybirds gather', line: 'Spiders and ladybirds everywhere in the warm late-September sun.', basis: 'Seven-spot ladybird, cross orbweaver recorded' },
  { id: 46, name: 'Panthercaps in the leaf litter', line: 'The cold comes in; toadstools appear under the trees.', basis: 'Panthercap recorded; mean 11.9 °C' },
  { id: 47, name: 'Skylarks gather to leave', line: 'A dry, cool week. Skylarks flock on the field; buzzards circle.', basis: 'Skylark, common buzzard recorded; 0 mm rain' },
  { id: 48, name: 'House spiders come indoors', line: 'The first cold nights bring the giant house spiders in from the garden.', basis: 'Giant house spider recorded; low 2.1 °C' },
  { id: 49, name: 'Serins in the tree tops', line: 'Mild and grey; small finches feed in the tree tops.', basis: 'European serin, goldfinch recorded' },
  { id: 50, name: 'Buzzards on the fence posts', line: 'Buzzards sit and wait over the short grass.', basis: 'Common buzzard recorded' },
  { id: 51, name: 'Cranes call overhead', line: 'Frost at night; cranes pass south over the city.', basis: 'Common crane recorded; low 0.6 °C' },
  { id: 52, name: 'White-fronted geese arrive', line: 'Heavy October rain, and the first wild geese from the north.', basis: 'Greater white-fronted goose recorded; 21.6 mm rain' },
  { id: 53, name: 'Starlings in the rain', line: 'Twenty millimetres more. Few go out to look; rooks and starlings own the field.', basis: '20 mm rain; 7 species recorded' },
  { id: 54, name: 'Inkcaps on the lawn', line: 'Hare’s-foot inkcaps and horse mushrooms after the rain.', basis: 'Hare’s-foot inkcap, horse mushroom recorded' },
  { id: 55, name: 'Woodpeckers in the bare trees', line: 'The leaves are down and the woodpeckers are easy to see.', basis: 'Great spotted woodpecker recorded; mean 6.2 °C' },
  { id: 56, name: 'Firethorn berries', line: 'Rain and orange firethorn; robins guard the berried hedges.', basis: 'Firethorn, robin recorded; 19 mm rain' },
  { id: 57, name: 'A falcon over the hangars', line: 'The first snow. A peregrine hunts the pigeons of the old terminal.', basis: 'Peregrine falcon recorded; 1.3 cm snow' },
  { id: 58, name: 'The ground freezes', line: 'Soil below zero. Owls roost close in the conifers.', basis: 'Long-eared owl recorded; soil −0.2 °C' },
  { id: 59, name: 'Oyster mushrooms on the stumps', line: 'A thaw; winter fungi grow on the dead wood.', basis: 'Oyster mushroom, velvet shank recorded' },
  { id: 60, name: 'Only the moss', line: 'Grey and still. One thing recorded all week: a beard-moss on a branch.', basis: 'Red beard-moss, the only record' },
  { id: 61, name: 'Owls in the winter roost', line: 'A mild wet week. Long-eared owls sleep by day in the same dense trees.', basis: 'Long-eared owl recorded; 13.5 mm rain' },
  { id: 62, name: 'Springtails in the frost', line: 'On frosty mornings tiny springtails still move in the moss.', basis: 'Springtail (Dicyrtomina) recorded; low −0.7 °C' },
  { id: 63, name: 'Quiet before the solstice', line: 'Short dark days; almost nothing recorded around the field.', basis: '1 species recorded' },
  { id: 64, name: 'Gulls on the frozen pond', line: 'The coldest week so far. Black-headed gulls and tufted ducks crowd the open water.', basis: 'Black-headed gull, tufted duck recorded; low −9.1 °C' },
  { id: 65, name: 'Snow between the years', line: 'Snow falls between Christmas and New Year; goldfinches at the seed heads.', basis: '3.3 cm snow; goldfinch recorded' },
  { id: 66, name: 'The year opens under snow', line: 'Ten centimetres of snow on the field at New Year.', basis: '9.9 cm snow, the year’s most' },
  { id: 67, name: 'Cormorants on the ice', line: 'Six below on average. Cormorants wait at the edge of the frozen water.', basis: 'Great cormorant recorded; mean −5.8 °C' },
  { id: 68, name: 'Fox tracks in the snow', line: 'Thirteen below at night; a red fox crosses the empty runway.', basis: 'Red fox recorded; low −13.1 °C' },
  { id: 69, name: 'A thaw, and hoof fungus', line: 'Just above freezing. Hoof fungus on the old beeches.', basis: 'Hoof fungus recorded; mean 1.7 °C' },
  { id: 70, name: 'Deadnettle in the frost', line: 'Frozen days, yet red deadnettle still in flower in a sheltered corner.', basis: 'Red deadnettle recorded; mean −3.5 °C' },
  { id: 71, name: 'Coypu at the canal', line: 'Grey thaw. A coypu swims in the cold canal water.', basis: 'Coypu recorded; 9.2 mm rain' },
  { id: 72, name: 'Parakeets in the frozen trees', line: 'The coldest end of the year, and the green parakeets still calling.', basis: 'Rose-ringed parakeet, the only record; mean −5.8 °C' },
];
