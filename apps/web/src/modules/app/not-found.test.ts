import { describe, expect, it } from "vite-plus/test";

import { rendersNotFoundPage } from "#/modules/app/not-found.ts";

describe(rendersNotFoundPage, () => {
  it("is true when the router flags a match for the 404 page", () => {
    expect(rendersNotFoundPage([{}, { _notFound: true }])).toBeTruthy();
  });

  it("is false when every match renders its route", () => {
    expect(rendersNotFoundPage([{}, { _notFound: false }])).toBeFalsy();
  });
});
