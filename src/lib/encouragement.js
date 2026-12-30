// Short encouraging lines for the job seeker's home page. One per login, in order, so it changes every time.
export const ENCOURAGEMENTS = [
  'Every application is a step forward, even the quiet ones.',
  'You only need one yes. Keep going.',
  "Progress beats perfection. Send one thoughtful application today.",
  'A follow-up today could be the reply you get tomorrow.',
  'Your experience counts. Tell the story of what you fixed.',
  "Rest is part of the plan. Take a breather, then pick one next step.",
  'Small, steady steps add up to an offer.',
  "Rejections redirect. They don't define you.",
  "Someone has already made the move you're making. Ask them how.",
  'Today is a good day to reach out to one person in your network.',
  'Tailored beats mass-sent. Quality applications get replies.',
  "You've handled hard things before. This is one more.",
  'Celebrate the interviews. Each one is practice for the right one.',
  'Your next role is looking for someone like you, too.',
];

// For recruiters: the same idea, pointed at closing the loop with candidates.
export const RECRUITER_ENCOURAGEMENTS = [
  'A two-line update today saves a candidate a week of wondering.',
  "Every candidate who hears back becomes a fan of your company, hired or not.",
  'Fast, kind replies are your best employer brand.',
  'Clear the oldest waits first. They matter most.',
  'Great hires notice how you treat every applicant.',
  'A respectful "no" is better than silence. Close the loop today.',
  'Small updates, sent often, build a pipeline people trust.',
];

/** The message for a given login number (1 = first login). Consecutive logins never repeat. */
export function encouragementFor(loginCount = 1, list = ENCOURAGEMENTS) {
  const n = list.length;
  return list[(((Math.max(1, loginCount) - 1) % n) + n) % n];
}
