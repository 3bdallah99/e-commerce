import { wrap } from "./types";

/** Half a turn shows the back of a card, a whole one the next product. */
export const HALF_TURN = Math.PI;
export const FULL_TURN = 2 * Math.PI;

/** The product whose front or back a card turned this far shows. */
export function productAt(turn: number, count: number): number {
  const turns = turn / FULL_TURN;
  // The front changes while the card shows its back, and the other way round.
  const showsFront = Math.cos(turn) >= 0;
  return wrap(showsFront ? Math.round(turns) : Math.floor(turns), count);
}

/** Where a card comes to rest after a finger let go of it. */
export function restingTurn(from: number, turn: number, speed: number): number {
  const start = Math.round(from / HALF_TURN);
  const moved = (turn + speed * 0.3) / HALF_TURN - start;
  // A bit over a third of the way is enough, so one swipe turns the card.
  const steps = moved > 0 ? Math.floor(moved + 0.64) : Math.ceil(moved - 0.64);
  return (start + steps) * HALF_TURN;
}

/** The same position of the card, without the whole turns before `goal`. */
export function nearestTurn(turn: number, goal: number): number {
  return goal + wrap(turn - goal + HALF_TURN, FULL_TURN) - HALF_TURN;
}
