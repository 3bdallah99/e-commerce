import { describe, expect, it } from "vitest";
import { allowedFulfillmentStatuses } from "./status";

describe("allowedFulfillmentStatuses", () => {
  it("allows delivery only after payment is confirmed", () => {
    expect(allowedFulfillmentStatuses("paid")).toContain("fulfilled");
    for (const status of ["pending_payment", "cancelled", "unknown"]) {
      expect(allowedFulfillmentStatuses(status)).not.toContain("processing");
      expect(allowedFulfillmentStatuses(status)).not.toContain("fulfilled");
    }
  });

  it("does not allow changes to a cancelled order", () => {
    expect(allowedFulfillmentStatuses("cancelled")).toEqual([]);
  });
});
