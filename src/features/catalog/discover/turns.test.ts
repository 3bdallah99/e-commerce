import { describe, expect, it } from "vitest";
import {
  FULL_TURN,
  HALF_TURN,
  movementFor,
  nearestTurn,
  productAt,
  restingTurn,
} from "./turns";

describe("productAt", () => {
  it("keeps a product on both sides of its card", () => {
    expect(productAt(0, 3)).toBe(0);
    expect(productAt(HALF_TURN, 3)).toBe(0);
    expect(productAt(FULL_TURN, 3)).toBe(1);
    expect(productAt(FULL_TURN + HALF_TURN, 3)).toBe(1);
  });

  it("goes round from the last product to the first, both ways", () => {
    expect(productAt(3 * FULL_TURN, 3)).toBe(0);
    expect(productAt(-FULL_TURN, 3)).toBe(2);
    expect(productAt(-HALF_TURN, 3)).toBe(2);
    expect(productAt(5 * FULL_TURN, 1)).toBe(0);
  });

  it("changes the front only while nobody sees it", () => {
    const back = HALF_TURN;
    expect(productAt(back - 1, 3)).toBe(0);
    expect(productAt(back + 1, 3)).toBe(0);
    expect(productAt(back + 1.6, 3)).toBe(1);
  });
});

describe("restingTurn", () => {
  it("goes back after a small movement", () => {
    expect(restingTurn(0, 0.3 * HALF_TURN, 0)).toBe(0);
    expect(restingTurn(0, -0.3 * HALF_TURN, 0)).toBeCloseTo(0);
  });

  it("turns the card over after a longer one, either way", () => {
    expect(restingTurn(0, 0.5 * HALF_TURN, 0)).toBe(HALF_TURN);
    expect(restingTurn(FULL_TURN, FULL_TURN - 0.5 * HALF_TURN, 0)).toBe(
      HALF_TURN,
    );
  });

  it("spins further when the finger was fast", () => {
    expect(restingTurn(0, 0.2 * HALF_TURN, 20)).toBe(2 * HALF_TURN);
  });
});

describe("nearestTurn", () => {
  it("drops whole turns but keeps the side that shows", () => {
    expect(nearestTurn(-2 * FULL_TURN + 0.4, 0)).toBeCloseTo(0.4);
    expect(nearestTurn(3 * FULL_TURN - 0.4, 3 * FULL_TURN)).toBeCloseTo(
      3 * FULL_TURN - 0.4,
    );
  });
});

describe("movementFor", () => {
  it("leaves a finger going up or down to the page", () => {
    expect(movementFor(2, -20, "touch")).toBe("page");
    expect(movementFor(-9, 12, "touch")).toBe("page");
  });

  it("turns the card when the finger goes sideways", () => {
    expect(movementFor(-20, 3, "touch")).toBe("card");
    expect(movementFor(12, 9, "touch")).toBe("card");
  });

  it("waits while the finger has hardly moved, so it can still be a hold", () => {
    expect(movementFor(0, 0, "touch")).toBeNull();
    expect(movementFor(3, -5, "touch")).toBeNull();
  });

  it("lets a mouse turn the card in any direction", () => {
    expect(movementFor(2, -20, "mouse")).toBe("card");
  });
});
