import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SkeletonBlock, SkeletonContainer } from "./skeleton";

describe("skeleton primitives", () => {
  it("renders accessible status attributes on SkeletonContainer", () => {
    const html = renderToStaticMarkup(
      createElement(
        SkeletonContainer,
        { label: "جارٍ تحميل المتجر…", className: "space-y-4" },
        createElement(SkeletonBlock, { className: "h-6 w-32" }),
      ),
    );

    expect(html).toContain('role="status"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('aria-label="جارٍ تحميل المتجر…"');
    expect(html).toContain('class="space-y-4"');
  });

  it("marks SkeletonBlock as aria-hidden with the skeleton class", () => {
    const html = renderToStaticMarkup(
      createElement(SkeletonBlock, { className: "h-10 w-full rounded-xl" }),
    );

    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('class="skeleton h-10 w-full rounded-xl"');
  });
});
