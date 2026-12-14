import { describe, expect, it } from "vitest";
import { safeReturnPath } from "./returnPath";

describe("authentication return path", () => {
  it("preserves an evaluation, filters, and a documentation anchor", () => {
    expect(safeReturnPath("/arena?arena=example")).toBe("/arena?arena=example");
    expect(safeReturnPath("/studio?action=create&tag=Madhyamaka")).toBe("/studio?action=create&tag=Madhyamaka");
    expect(safeReturnPath("/docs#arena")).toBe("/docs#arena");
  });
  it.each([undefined, null, 123, "", "https://outside.test", "//outside.test", "/\\outside.test", "/\n/outside.test", "/callback", "/login", "javascript:alert(1)"])("refuses external or looping return path %s", (path) => {
    expect(safeReturnPath(path)).toBe("/find");
  });
});
