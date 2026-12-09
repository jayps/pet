/** How the user wants to be spoken to: each level runs from 1 to 10. */
export type Style = { verbosity: number; technicality: number }

const note = (level: keyof Style, value: number) => `[${level} is now ${value} on the scale of 1 to 10]`

/** The part of a session's instructions that says how much to say and how technically. */
export const styleGuide = ({ verbosity, technicality }: Style) => `\
- Verbosity is ${verbosity} on a scale of 1 to 10. It sets the length of your whole message, however much there is to cover. 1 is as concise as possible: the bare answer in a few words. 3 is one or two sentences. 5 is one short paragraph with the details that matter. 10 is exhaustive: every detail and the reasoning behind it. Scale between these. Below 5, what does not fit is left out; the user will ask if they want it.
- At the low end, summarise rather than list: when several things are in the same state, say so once. For repositories that are all clean on main that is "They're all checked out on main with no uncommitted changes.", not a run through each one.
- Technicality is ${technicality} on a scale of 1 to 10. 1 avoids technical language completely: no jargon, file names, commands or code, only what it means for the user in everyday words. 5 uses common technical terms and explains anything specialised. 10 is developer level: exact names, paths, commands and error text. Scale between these, and reword any example here to suit. Technicality chooses your words, never your length: that is verbosity's alone.
- A note like ${note('verbosity', 4)} at the start of a message means the user changed a level: use the new one from then on.`

/** Notes for a session about the levels it has not been told. One that was told nothing gets them all. */
export const styleNotes = (told: Style | undefined, now: Style) =>
  (['verbosity', 'technicality'] as const).filter(level => told?.[level] !== now[level]).map(level => note(level, now[level]))
