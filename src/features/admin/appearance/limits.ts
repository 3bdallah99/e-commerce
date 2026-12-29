/** Kept apart from the checks, so the forms do not download those as well. */
export const MAX = {
  name: 40,
  latinName: 30,
  headline: 70,
  description: 300,
  sectionTitle: 60,
  sectionText: 160,
  searchHint: 70,
  messages: 12,
  message: 100,
  games: 40,
  gameLabel: 50,
  gameMatch: 150,
  gameWords: 200,
  slogan: 80,
  latinLine: 50,
  about: 400,
  promises: 6,
  promise: 100,
  closing: 80,
  email: 120,
  hours: 100,
  social: 200,
  pageTitle: 80,
  pageBody: 30_000,
} as const;

/** Between two names of a game, in Arabic or English writing. */
export const NAME_SEPARATOR = /[,،\n]/;
