import type { CalendarText } from '../en/calendar';

/** The German page has two readings, Berlin and the traditional names; Wainscott's is offered in English only. */
export const calendar: CalendarText = {
  meta: {
    title: 'Berlins 72 Jahreszeiten | Microseasons',
    description:
      'Das Berliner Jahr in 72 kurzen Jahreszeiten von etwa fünf Tagen, benannt nach dem, was am Tempelhofer Feld zu sehen und zu hören ist, neben den alten japanischen Namen.',
  },
  eyebrow: '72 kleine Jahreszeiten · für Berlin',
  title: 'Das Jahr in 72 kurzen Jahreszeiten.',
  intro:
    'Ein alter japanischer Kalender teilt das Jahr in 72 Zeiten von etwa fünf Tagen. Jede heißt nach etwas, das man draußen bemerken kann. Hier haben sie neue Namen, für einen Ort in Berlin.',
  makeOne: 'Einen Kalender für den eigenen Ort erstellen',
  today: 'Heute: Jahreszeit {id}, {name} · {dates}',
  quarters: ['Frühling', 'Sommer', 'Herbst', 'Winter'],
  wheel: {
    months: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
    label: 'Das Jahr als Rad aus 72 kleinen Jahreszeiten, oben beginnend am 4. Februar. Mit den Pfeiltasten geht es rundherum.',
    today: 'Heute',
    count: '{n} von 72',
    read: 'Unten lesen',
    previous: 'Vorige Jahreszeit',
    next: 'Nächste Jahreszeit',
    back: 'Zurück zu heute',
  },
  seasons: {
    readAs: 'Lesen als',
    readAsLabel: 'Den Kalender lesen als',
    readings: { berlin: 'Berlin, Tempelhofer Feld', wainscott: 'Wainscott, Long Island', japan: 'Altjapanisch' },
    about: {
      berlin:
        'Geschrieben nach einem Jahr am Tempelhofer Feld (Februar 2025 bis Februar 2026): was Menschen in jeweils fünf Tagen im Umkreis von 3 km gemeldet haben, und das Wetter dazu aus einem Wettermodell. Eine Jahreszeit öffnen zeigt, worauf sie beruht. Ein Jahr an einem Ort, keine Regel.',
      wainscott: '',
      japan: 'Die überlieferten Namen, vor Jahrhunderten für Japan geschrieben. Sie beschreiben Japans Jahreszeiten, nicht die von Berlin. In jeder Jahreszeit steht auch ihr Berliner Name.',
    },
    jump: 'Springen zu',
    jumpLabel: 'Zu einem Teil des Jahres springen',
    drawing: 'Zeichnung: {name}',
    ourReading: 'Unsere Lesart.',
    fromRecord: 'Aus den Daten: {basis}',
    traditional: 'Überliefert:',
    ourReadingFor: 'Unsere Lesart',
    forBerlin: 'für Berlin: {name}',
    forWainscott: '',
    openObservatory: 'Im Observatorium öffnen',
    ask: ['Wie hieße der Frühling bei Ihnen?', 'Wie hieße der Sommer bei Ihnen?', 'Wie hieße der Herbst bei Ihnen?', 'Wie hieße der Winter bei Ihnen?'],
    make: 'Kalender für meinen Ort erstellen',
  },
};
