/** Kept apart from the checks, so the forms do not download those as well. */
export const MAX = {
  instructions: 3000,
  messageName: 60,
  messageBody: 1500,
  messages: 50,
  /** What the customer reads in their order, codes included. */
  note: 4000,
  reference: 100,
} as const;
