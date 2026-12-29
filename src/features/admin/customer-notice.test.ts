import { expect, it } from "vitest";
import { customerNotice } from "./customer-notice";

it("tells the customer which order it is and where to open it", () => {
  const url = "https://store.example/orders/1";
  const text = customerNotice({
    state: "done",
    customerName: "أحمد",
    orderNumber: "PV-20261229-A1B2C3",
    storeName: "متجري",
    url,
  });
  for (const part of ["أحمد", "PV-20261229-A1B2C3", "متجري", "جاهز"]) {
    expect(text).toContain(part);
  }
  // Alone on the last line, so nothing after it becomes part of the link.
  expect(text.split("\n").at(-1)).toBe(url);
});
