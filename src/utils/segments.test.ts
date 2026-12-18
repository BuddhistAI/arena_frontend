import { expect, it } from "vitest";
import { checkText } from "./segments";

it("ignores spaces, line breaks and <small>, but no Tibetan character", () => {
  expect(checkText("ཀ་ཁ། །ག༌ང་།", "ཀ་ཁ། །\n\n<small>ག་ང་།</small>")).toEqual({ kept: true });
  expect(checkText("ཀ་ཁ།", "ཀ་ག།")).toEqual({ kept: false, expected: "ཀ་ཁ།", found: "ཀ་ག།" });
  expect(checkText("ཀ་ཁ།", "ཀ་ཁ།ག")).toMatchObject({ kept: false });
  expect(checkText("ཀ་ཁ།", "")).toMatchObject({ kept: false, found: "" });
  expect(checkText("No Tibetan", "No")).toBeNull();
});
