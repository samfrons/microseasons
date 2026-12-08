/**
 * Cyanotype plates by Anna Atkins (1799–1871), from Photographs of British
 * Algae: Cyanotype Impressions (1843–53) and her cyanotypes of plants.
 * Scans: The Metropolitan Museum of Art, Open Access (public domain, CC0).
 * Cropped to the printed page; see each metUrl for the full record.
 *
 * Why these: Atkins let sunlight and time draw living things onto paper.
 * Microseasons asks a class to let living mud keep its record of the year.
 * Blueprints were cyanotypes too, so the engineering drawings share the ink.
 */
import type { StaticImageData } from 'next/image';
import himanthalia from '@/assets/atkins/himanthalia-lorea.jpg';
import chorda from '@/assets/atkins/chorda-filum.jpg';
import cystoseira from '@/assets/atkins/cystoseira-granulata.jpg';
import ptilota from '@/assets/atkins/ptilota-plumosa.jpg';
import halydrys from '@/assets/atkins/halydrys-siliquosa.jpg';
import spiraea from '@/assets/atkins/spiraea-aruncus.jpg';
import ceramium from '@/assets/atkins/ceramium-rubrum.jpg';
import gelidium from '@/assets/atkins/gelidium-rostratum.jpg';
import rhodomenia from '@/assets/atkins/rhodomenia-polycarpa.jpg';
import desmarestia from '@/assets/atkins/desmarestia-aculeata.jpg';

export interface Plate {
  title: string;
  date: string;
  metUrl: string;
  alt: string;
  src: StaticImageData;
}

const met = (id: number) => `https://www.metmuseum.org/art/collection/search/${id}`;

export const plates = {
  himanthalia: {
    title: 'Himanthalia lorea',
    date: 'ca. 1853',
    metUrl: met(291507),
    alt: 'Cyanotype of thongweed: long pale ribbons looping across a deep blue page.',
    src: himanthalia,
  },
  chorda: {
    title: 'Chorda filum',
    date: 'ca. 1853',
    metUrl: met(291518),
    alt: 'Cyanotype of a seaweed with long thin strands sweeping up from a single holdfast.',
    src: chorda,
  },
  cystoseira: {
    title: 'Cystoseira granulata',
    date: 'ca. 1853',
    metUrl: met(291505),
    alt: 'Cyanotype of a finely branched seaweed spreading like a fern across the page.',
    src: cystoseira,
  },
  ptilota: {
    title: 'Ptilota plumosa',
    date: 'ca. 1853',
    metUrl: met(291528),
    alt: 'Cyanotype of four feathery seaweed fronds, dense and white on blue.',
    src: ptilota,
  },
  halydrys: {
    title: 'Halydrys siliquosa',
    date: 'ca. 1853',
    metUrl: met(291512),
    alt: 'Cyanotype of a branching seaweed with small pod-shaped bladders.',
    src: halydrys,
  },
  spiraea: {
    title: 'Spiraea aruncus (Tyrol)',
    date: '1851–54',
    metUrl: met(285421),
    alt: 'Cyanotype of a goat’s-beard plant: broad toothed leaves beside a plume of tiny flowers.',
    src: spiraea,
  },
  ceramium: {
    title: 'Ceramium rubrum',
    date: 'ca. 1853',
    metUrl: met(291534),
    alt: 'Cyanotype of a red seaweed, a dense fan of fine branching threads.',
    src: ceramium,
  },
  gelidium: {
    title: 'Gelidium rostratum',
    date: 'ca. 1853',
    metUrl: met(291526),
    alt: 'Cyanotype of several small branching seaweeds scattered over the page.',
    src: gelidium,
  },
  rhodomenia: {
    title: 'Rhodomenia polycarpa',
    date: 'ca. 1853',
    metUrl: met(286896),
    alt: 'Cyanotype of a flat, forked seaweed with broad pale blades.',
    src: rhodomenia,
  },
  desmarestia: {
    title: 'Desmarestia aculeata',
    date: 'ca. 1853',
    metUrl: met(291514),
    alt: 'Cyanotype of a single slender seaweed with fine side branches.',
    src: desmarestia,
  },
} satisfies Record<string, Plate>;

export function plateCredit(p: Plate): string {
  return `${p.title}. Anna Atkins, cyanotype, ${p.date}. The Metropolitan Museum of Art, public domain.`;
}
