/**
 * The voices a calendar's owner can ask for. "Plain" is how every calendar is
 * first written. The others change the manner of the wording only: the
 * subjects, the dates and the records the entries rest on stay as they are.
 */
export const VOICES = ['plain', 'lyrical', 'notebook', 'seventeen', 'children'] as const;
export type Voice = (typeof VOICES)[number];

export const VOICE_LABEL: Record<Voice, string> = {
  plain: 'Plain',
  lyrical: 'Lyrical',
  notebook: 'Field notebook',
  seventeen: 'Seventeen syllables',
  children: 'For children',
};

/** Added to the writing instructions; nothing for the plain voice. */
export const VOICE_RULES: Record<Voice, string> = {
  plain: '',
  lyrical:
    'VOICE: lyrical. Let the name and the line carry more sound and image than the plain manner: a rhythm, one exact sensory detail. Everything said must still be something the records show; add no invented fact and no abstraction.',
  notebook:
    'VOICE: field notebook. Write the line as a naturalist jots it on the day: clipped phrases, what was seen, where and how many, the figure from the record. No full sentence is needed. The name stays a short plain phrase.',
  seventeen:
    'VOICE: seventeen syllables. Write the line as a verse of about seventeen syllables in three short phrases separated by " / ", in the manner of a haiku: one thing seen, in the present, no rhyme. This replaces the "one sentence" rule for the line. The name stays a short plain phrase.',
  children:
    'VOICE: for children. Write for a child of about eight: short everyday words, a thing they could go outside and look for. Say figures simply ("warm enough for no coat", "dark before supper") and keep the exact figure for the basis.',
};

export const isVoice = (v: unknown): v is Voice => typeof v === 'string' && (VOICES as readonly string[]).includes(v);
