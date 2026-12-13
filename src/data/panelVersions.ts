/**
 * Every version of the panel drawn so far that has a model. Shown on the
 * installation page under "Earlier designs"; each still is the model's own first frame.
 */
export const PANEL_VERSIONS: { img: string; name: string; note: string; href: string; alt: string }[] = [
  { img: 'table-touch', name: 'Oak base, small screen', note: 'Algae over five sediments in oak, with a screen that names the season. The one a clicked panel opens as.', href: '/installation?panel=touch#whole', alt: 'A hanging glass panel of green algae over a dark oak base of sediment channels, with a small screen on the glass' },
  { img: 'table', name: 'Oak base, fabric screen', note: 'The same panel with a hung cloth for projection in place of the screen. The current design.', href: '/installation?panel=fabric#whole', alt: 'The same panel with a small fabric screen hung in front of the glass' },
  { img: 'panel-built', name: 'The plain hanging panel', note: 'Algae above one band of mud, behind glass: the cell every other version is built on.', href: '/installation#parts', alt: 'A tall glass panel of pale green algae over a band of mud, hung from two wires' },
  { img: 'panel-apart', name: 'Taken apart', note: 'All of its parts pulled apart in order, each with its material.', href: '/installation#parts', alt: 'The hanging panel pulled apart into glass, frame, electrodes and mud' },
  { img: 'table-below', name: 'Glass above, oak below', note: 'A separate oak section strapped under the glass panel.', href: '/installation?panel=below#whole', alt: 'A glass panel of algae with a square oak contour section hung beneath it' },
  { img: 'table-beside', name: 'Glass beside oak', note: 'The oak section as tall as the glass, hung next to it.', href: '/installation?panel=beside#whole', alt: 'A glass panel of algae with a larger oak contour section hung beside it' },
  { img: 'table-upright', name: 'Upright oak panel', note: 'The ground around the site cut into oak, on its own as one large panel.', href: '/installation?panel=upright#whole', alt: 'A large square oak panel cut into contour channels of different sediments' },
  { img: 'table-flat', name: 'Contour table', note: 'The first version: the same ground laid flat as a table under water and glass.', href: '/installation?panel=flat#whole', alt: 'A low oak table whose top is cut into contour channels' },
  { img: 'ring', name: 'Seventy-two in a ring', note: 'Each panel carrying a satellite picture over a microscope view of its five days.', href: '/installation?panel=ring#whole', alt: 'Glass panels hung in a ring in a dark room' },
  { img: 'hall', name: 'The hall', note: 'Three rings you can walk between, lit by season. The view the Observatory opens on.', href: '/observatory', alt: 'A dark hall with 72 lit panels hung in rings' },
  { img: 'monolith', name: 'Standing wall', note: 'An earlier form: 72 smaller cells in one freestanding wall, 36 to a face. Since reworked as the standing calendar.', href: '/standing-calendar', alt: 'A freestanding wall of 36 small green panels on a stand' },
  { img: 'standing-grid', name: 'Standing calendar', note: 'The wall reworked as a grid on an open steel frame.', href: '/standing-calendar', alt: 'A grid of small panels on a black steel frame' },
];

/**
 * Concept pictures from the first rounds of the design: a wall-hung form, in
 * oak, lit from behind. Made with an image generator to find the look, before
 * the 3D models above existed. They are not photographs and nothing in them
 * has been built; the caption on the page says so.
 */
export const CONCEPT_PICTURES: { img: string; name: string; alt: string }[] = [
  { img: 'wall-warm', name: 'Wall of panels, daylight', alt: 'A concept picture: rows of glass algae panels in pale wooden frames on a white wall, lit warmly from behind' },
  { img: 'grid-at-night', name: 'The grid lit at night', alt: 'A concept picture: a dark wooden grid of glowing green and blue panels, a hand touching one' },
  { img: 'oak-blocks', name: 'Engraved oak blocks', alt: 'A concept picture: staggered oak blocks, each with a green window and a season engraved in the wood' },
  { img: 'grid-seasonal', name: 'A year from pale to deep green', alt: 'A concept picture: a wooden grid of panels running from pale spring green to deep green' },
  { img: 'panel-lights', name: 'One panel and its day lights', alt: 'A concept picture: framed panels with a row of small lights under each, one being pressed' },
  { img: 'grid-colour', name: 'Colour by season', alt: 'A concept picture: a dark wall of panels glowing in many colours' },
  { img: 'woodblock', name: 'Woodblock seasons', alt: 'A concept picture: small wooden blocks each engraved with a scene for one season' },
];

