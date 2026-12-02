import { describe, expect, it } from "vitest";
import { withDocumentTitle } from "./appShell";

describe("withDocumentTitle", () => {
  it("replaces the document title and escapes the tenant name", () => {
    const html = "<html><head><title>Luxury Hotel - Special Guest Experience</title></head></html>";

    expect(withDocumentTitle(html, `Tom & "Jerry" <Hotel>`)).toBe(
      "<html><head><title>Tom &amp; &quot;Jerry&quot; &lt;Hotel&gt;</title></head></html>",
    );
  });
});
