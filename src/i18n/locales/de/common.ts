import type { CommonText } from '../en/common';

export const common: CommonText = {
  plate: {
    pl: 'Taf.',
    cyanotype: 'Cyanotypie',
    circa: 'um',
    credit: '{title}. Anna Atkins, Cyanotypie, {date}. The Metropolitan Museum of Art, gemeinfrei.',
    alt: {
      himanthalia: 'Cyanotypie eines Riementangs: lange, helle Bänder, die sich in Schleifen über eine tiefblaue Seite ziehen.',
      chorda: 'Cyanotypie einer Meeresalge mit langen, dünnen Strängen, die aus einem einzigen Haftfuß nach oben schwingen.',
      cystoseira: 'Cyanotypie einer fein verzweigten Meeresalge, die sich wie ein Farn über die Seite ausbreitet.',
      ptilota: 'Cyanotypie von vier fedrigen Algenwedeln, dicht und weiß auf Blau.',
      halydrys: 'Cyanotypie einer verzweigten Meeresalge mit kleinen, schotenförmigen Schwimmblasen.',
      spiraea: 'Cyanotypie eines Waldgeißbarts: breite, gezähnte Blätter neben einer Rispe aus winzigen Blüten.',
      ceramium: 'Cyanotypie einer Rotalge, ein dichter Fächer aus feinen, verzweigten Fäden.',
      gelidium: 'Cyanotypie mehrerer kleiner, verzweigter Meeresalgen, über die Seite verstreut.',
      rhodomenia: 'Cyanotypie einer flachen, gegabelten Meeresalge mit breiten, hellen Blättern.',
      desmarestia: 'Cyanotypie einer einzelnen, schlanken Meeresalge mit feinen Seitenästen.',
    },
  },
  strata: {
    months: ['Jan', 'Feb', 'März', 'Apr', 'Mai', 'Juni', 'Juli', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
    /** A day and a short month. */
    day: '{d}. {m}',
    aria: 'Die 72 Jahreszeiten als Schichten über ein Jahr gelegt, von Januar bis Dezember.',
    today: 'heute',
    point: 'Zeigen Sie auf eine Schicht',
    todayLabel: 'Heute, Kō {id} von 72 · {from} – {to}',
    otherLabel: 'Kō {id} von 72 · {from} – {to}',
  },
  mudCell: {
    aria: 'Schnitt durch eine Schlammzelle: ein Glas mit Deckel, Wasser über Schlamm, eine Kathode im Wasser, eine Anode im Schlamm vergraben und ein Draht von der Anode über einen Widerstand zur Kathode, mit einem Spannungsmesser am Widerstand.',
    air: 'Luft',
    water: 'Wasser, mit Sauerstoff',
    mud: 'Schlamm, ohne Sauerstoff',
    parts: [
      { part: 'Glas mit Deckel', note: 'Etwa ein Liter, durchsichtig, damit die Klasse die Schichten sehen kann.' },
      { part: 'Wasser', note: 'Hält den Sauerstoff, den die Kathode braucht.' },
      { part: 'Kathode', note: 'Kohlenstoff, oben, wo der Sauerstoff die Elektronen aufnimmt.' },
      { part: 'Schlamm vom Ort', note: 'Bringt die Bakterien und ihre Nahrung mit. Unter der Oberfläche gibt es keinen Sauerstoff.' },
      { part: 'Anode und Bakterien', note: 'Kohlenstofffilz, vergraben. Die Bakterien geben ihre Elektronen an ihn ab.' },
      { part: 'Fester Widerstand', note: 'In jeder Klasse derselbe Wert, damit sich die Messwerte vergleichen lassen.' },
      { part: 'Spannungsmesser', note: 'Misst die Spannung am Widerstand, einmal in jeder Jahreszeit.' },
    ],
  },
  cardLabels: { number: 'Jahreszeit {n}', school: 'Ihre Schule', begins: 'beginnt, wenn', predict: 'wir sagen voraus' },
  seasonCards: [
    { name: 'Erster Frost auf dem Sportplatz', signal: 'das Gras vor der ersten Stunde weiß ist', prediction: 'Unsere Zellen werden in der Kälte langsamer' },
    { name: 'Die Eiche am Tor treibt aus', signal: 'die Hälfte der Knospen offen ist', prediction: 'Der Schlamm wird wärmer, die Spannung steigt' },
    { name: 'Mauersegler wieder über den Dächern', signal: 'in der Pause drei oder mehr zu sehen sind', prediction: 'Keine Änderung: Die Vögel berühren den Schlamm nicht' },
  ],
};
