/** /calendar: the wheel, the 72 entries and the words round them. The entries themselves are in src/data. */
export const calendar = {
  meta: {
    title: '72-season calendar | Microseasons',
    description:
      'All 72 microseasons, each about five days long, named for what happens at Tempelhofer Feld in Berlin, and again for Wainscott on Long Island, beside the traditional Japanese names.',
  },
  eyebrow: '72 microseasons · read for Berlin and Wainscott',
  title: 'The year in 72 short seasons.',
  intro:
    'Japan’s traditional calendar divides the year into 24 solar terms, and each of those into three microseasons of about five days, each named for something you could notice outdoors. Here they are named again for one place in Berlin, and for Wainscott on Long Island.',
  makeOne: 'Make one for your own town',
  today: 'Today: microseason {id}, {name} · {dates}',
  quarters: ['Spring', 'Summer', 'Autumn', 'Winter'],
  wheel: {
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    label: 'The year as a wheel of 72 microseasons, starting on 4 February at the top. Use the arrow keys to move round it.',
    today: 'Today',
    count: '{n} of 72',
    read: 'Read it below',
    previous: 'Previous microseason',
    next: 'Next microseason',
    back: 'Back to today',
  },
  seasons: {
    readAs: 'Read it as',
    readAsLabel: 'Read the calendar as',
    readings: { berlin: 'Berlin, Tempelhofer Feld', wainscott: 'Wainscott, Long Island', japan: 'Traditional Japanese' },
    about: {
      berlin:
        'Written for this site from one year at Tempelhofer Feld (February 2025 to February 2026): what people recorded within 3 km in each five days, and the weather a model gives for them. Open a season to see what its line rests on. One year at one place, not a rule.',
      wainscott:
        'Written for this site for a farming hamlet on the Atlantic shore of Long Island, New York: from ten years of weather for each five days (2016 to 2025), the length of the day, the weeks in which people recorded each species nearby, and the holidays. In °F and inches, as Wainscott gives them. Open a season to see what its line rests on; "local knowledge" marks what the records cannot show and nobody there has yet checked.',
      japan:
        'The traditional names, written for Japan centuries ago. They describe Japan’s seasons, not Berlin’s or Wainscott’s. Open a season for its Berlin and Wainscott names.',
    },
    jump: 'Jump to',
    jumpLabel: 'Jump to a part of the year',
    drawing: 'Drawing: {name}',
    ourReading: 'Our reading.',
    fromRecord: 'From the record: {basis}',
    traditional: 'Traditional:',
    ourReadingFor: 'Our reading',
    forBerlin: 'for Berlin: {name}',
    forWainscott: 'for Wainscott: {name}',
    openObservatory: 'Open in the Observatory',
    ask: ['What would spring be called where you live?', 'What would summer be called where you live?', 'What would autumn be called where you live?', 'What would winter be called where you live?'],
    make: 'Make a calendar for my town',
  },
};

export type CalendarText = typeof calendar;
