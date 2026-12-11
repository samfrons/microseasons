/**
 * What the standing calendar is, in five rows. Shared by its own page and by
 * the installation page's "Join seventy-two" section.
 */
import { MONOLITH } from '@/lib/twin/build-calendar';

export function standingFacts(panelCount: number): [string, string][] {
  return [
    ['Panels', `${panelCount}: ${MONOLITH.cols * MONOLITH.rows} on each of two faces, ${MONOLITH.cols} across and ${MONOLITH.rows} up, each ${MONOLITH.mm.w} × ${MONOLITH.mm.h} mm and landscape. Read from the top left like a page.`],
    ['A panel', 'A black anodised frame and a glass front; the green culture above, a band of mud below. Its colour is the tint drawn for its microseason, a design choice and not a measured pigment.'],
    ['Light', 'Warm light from the cavity between the two faces shows in the gaps. The panel for today has its own edge light on.'],
    ['Culture', 'One glass tube per face runs in the grooves under each row and round the row ends, from a vessel on the stand and back.'],
    ['Stand', `An open frame of black steel box section, ${MONOLITH.plinth.hMm} mm high on ${MONOLITH.plinth.dMm} mm feet. The culture vessel and the pump sit on its shelf, in view.`],
  ];
}
