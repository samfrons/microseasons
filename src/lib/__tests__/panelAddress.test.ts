import { PARTS } from '../twin/fabrication';
import { CLOSED, allDetailSegments, describeDetail, detailSegments, parseDetail } from '../panelAddress';

describe('panel addresses on the Observatory', () => {
  it('gives no words when no panel is open', () => {
    expect(detailSegments(CLOSED)).toEqual([]);
    expect(parseDetail([])).toEqual(CLOSED);
  });

  it('names each way of showing an opened panel', () => {
    expect(detailSegments({ open: true, show: 'own', part: null, tab: 'season' })).toEqual(['panel']);
    expect(detailSegments({ open: true, show: 'drawing', part: null, tab: 'season' })).toEqual(['drawing']);
    expect(detailSegments({ open: true, show: 'apart', part: 'anode', tab: 'time' })).toEqual(['taken-apart', 'anode', 'through-time']);
    expect(detailSegments({ open: true, show: 'hall', part: null, tab: 'time' })).toEqual(['in-the-hall', 'through-time']);
  });

  it('keeps a part only while the panel is taken apart', () => {
    expect(detailSegments({ open: true, show: 'own', part: 'anode', tab: 'season' })).toEqual(['panel']);
  });

  it('reads back every address it gives out', () => {
    const all = allDetailSegments();
    // Three views, each with or without the "Through time" tab, and taken apart with or without each part.
    expect(all.length).toBe(3 * 2 + (PARTS.length + 1) * 2);
    for (const s of all) expect(detailSegments(parseDetail(s)!)).toEqual(s);
  });

  it('turns down anything else', () => {
    expect(parseDetail(['nonsense'])).toBeNull();
    // Words every object answers to are not views.
    for (const word of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) expect(parseDetail([word])).toBeNull();
    expect(parseDetail(['panel', 'anode'])).toBeNull();
    expect(parseDetail(['taken-apart', 'not-a-part'])).toBeNull();
    expect(parseDetail(['panel', 'through-time', 'extra'])).toBeNull();
  });

  it('describes the view for the page title', () => {
    expect(describeDetail({ open: true, show: 'apart', part: 'anode', tab: 'time' })).toBe('taken apart: Anode, through time');
  });
});
