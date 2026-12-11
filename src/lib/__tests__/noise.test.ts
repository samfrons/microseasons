import fs from 'fs';
import path from 'path';
import { AIRPORTS, SOUND_VIEWS, bandLabel, fieldListening, flying, hasNoise, inWindow, isSound, listeningShare, noise, noisePicture, noiseYears, quietestBand, rumbleGain, shareOver, RUMBLE_BASE, SKYLARK_SONG } from '@/lib/noise';
import { placeKeys } from '@/lib/observatory';
import { TIERS } from '@/lib/scales';

describe('noise maps', () => {
  it('exist for Berlin and say so for the other places', () => {
    expect(hasNoise('berlin')).toBe(true);
    expect(placeKeys.filter(hasNoise)).toEqual(['berlin']);
    expect(noiseYears('berlin')).toEqual([2007, 2012, 2017, 2022]);
    expect(noiseYears('kyoto')).toEqual([]);
  });
  it('have a picture on disk for every window of every year', () => {
    for (const y of noiseYears('berlin'))
      for (const w of ['city-air', 'city-all', 'square-all', 'field-all'] as const) expect(fs.existsSync(path.join(process.cwd(), 'public', noisePicture('berlin', w, y)))).toBe(true);
  });
  it('account for the whole of the square and of the field in every year', () => {
    const b = noise.berlin!;
    for (const y of Object.values(b.years)) {
      expect(y.squareShare).toHaveLength(7);
      expect(y.squareShare.reduce((a, s) => a + s, 0)).toBeCloseTo(1, 2);
      expect(y.fieldShare.reduce((a, s) => a + s, 0)).toBeCloseTo(1, 2);
      // A map that stops at 55 dB has nothing in the band below it.
      if (y.allFloor === 55) expect(y.squareShare[0]).toBe(0);
    }
  });
  it('show aircraft noise leaving the city once Tegel closed', () => {
    const y = noise.berlin!.years;
    expect(y['2017'].airKm2['55']).toBeGreaterThan(50);
    expect(y['2022'].airKm2['55']).toBeLessThan(y['2017'].airKm2['55'] / 5);
    // No aircraft noise over 55 dB reaches the field in any mapped year.
    for (const r of Object.values(y)) expect(r.airNearestKm).toBeGreaterThan(5);
  });
  it('carries the outline of the field', () => {
    const f = noise.berlin!.field;
    expect(f.areaM2).toBeGreaterThan(2_000_000);
    // The site lies inside the 3 km window, and so does the whole outline.
    for (const ring of f.rings)
      for (const [lon, lat] of ring) {
        const { u, v } = inWindow(noise.berlin!, 3, lat, lon);
        expect(u).toBeGreaterThan(0);
        expect(u).toBeLessThan(1);
        expect(v).toBeGreaterThan(0);
        expect(v).toBeLessThan(1);
      }
    const mid = inWindow(noise.berlin!, 3, noise.berlin!.lat, noise.berlin!.lon);
    expect(mid.u).toBeCloseTo(0.5, 6);
    expect(mid.v).toBeCloseTo(0.5, 6);
  });
});

describe('bands in words', () => {
  it('names the quietest band by what the map can tell apart', () => {
    expect(bandLabel(1, 50)).toBe('50 dB or less');
    expect(bandLabel(2, 50)).toBe('50 to 55 dB');
    expect(bandLabel(2, 55)).toBe('55 dB or less');
    expect(bandLabel(5, 55)).toBe('65 to 70 dB');
    expect(bandLabel(7, 50)).toBe('Over 75 dB');
    expect(bandLabel(0, 50)).toBe('Outside the map');
  });
});

describe('listening area', () => {
  it('halves with 3 dB and falls to a tenth with 10 dB', () => {
    expect(listeningShare(0)).toBe(1);
    expect(listeningShare(0.6)).toBeCloseTo(0.5, 2);
    expect(listeningShare(1)).toBeCloseTo(0.316, 3);
    expect(listeningShare(2)).toBeCloseTo(0.1, 5);
    expect(listeningShare(-1)).toBe(1);
  });
  it('is measured against the quietest band that covers real ground', () => {
    expect(quietestBand([0, 0.004, 0.5, 0.496, 0, 0, 0])).toBe(3);
    expect(fieldListening([0, 0, 1, 0, 0, 0, 0])).toBe(1);
    expect(fieldListening([0, 0, 0.5, 0.5, 0, 0, 0])).toBeCloseTo(0.658, 3);
    const f = fieldListening(noise.berlin!.years['2022'].fieldShare);
    expect(f).toBeGreaterThan(0.3);
    expect(f).toBeLessThan(0.8);
  });
  it('adds up the ground over a level', () => {
    expect(shareOver([0.1, 0.2, 0.3, 0.2, 0.1, 0.05, 0.05], 55)).toBeCloseTo(0.7, 5);
    expect(shareOver([0.1, 0.2, 0.3, 0.2, 0.1, 0.05, 0.05], 75)).toBeCloseTo(0.05, 5);
  });
});

describe('the sound views', () => {
  it('say what kind of knowledge each is and sit in a known tier', () => {
    expect(SOUND_VIEWS.map((v) => v.kind)).toEqual(['Model', 'Model', 'Model', 'Witnessed']);
    for (const v of SOUND_VIEWS) {
      expect(Object.keys(TIERS)).toContain(v.tier);
      expect(isSound(v.key)).toBe(true);
    }
    expect(isSound('satellite')).toBe(false);
  });
  it('know which airport was flying in which map', () => {
    const [thf, txl, ber] = AIRPORTS.berlin!;
    expect([2007, 2012, 2017, 2022].map((y) => flying(thf, y))).toEqual([true, false, false, false]);
    expect([2007, 2012, 2017, 2022].map((y) => flying(txl, y))).toEqual([true, true, true, false]);
    expect([2007, 2012, 2017, 2022].map((y) => flying(ber, y))).toEqual([true, true, true, true]);
  });
});

describe('the sound to listen to', () => {
  it('has the recording on disk, with its credit and licence', () => {
    expect(fs.existsSync(path.join(process.cwd(), 'public', SKYLARK_SONG.src))).toBe(true);
    expect(SKYLARK_SONG.by.length).toBeGreaterThan(3);
    expect(SKYLARK_SONG.licenceUrl).toMatch(/^https:\/\/creativecommons\.org\//);
    expect(SKYLARK_SONG.page).toMatch(/^https:\/\/www\.inaturalist\.org\/observations\/\d+$/);
  });
  it('raises the rumble by a true 5 dB for each band, within limits', () => {
    expect(rumbleGain(0)).toBe(RUMBLE_BASE);
    expect(20 * Math.log10(rumbleGain(1) / rumbleGain(0))).toBeCloseTo(5, 6);
    expect(20 * Math.log10(rumbleGain(4) / rumbleGain(0))).toBeCloseTo(20, 6);
    expect(rumbleGain(-2)).toBe(RUMBLE_BASE);
    expect(rumbleGain(9)).toBe(rumbleGain(6));
    expect(rumbleGain(6)).toBeLessThan(1.5);
  });
});
