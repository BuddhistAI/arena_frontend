import { describe, expect, it } from "vitest";
import { scriptLang } from "./script";

describe("scriptLang", () => {
  it("marks text that is mostly Tibetan", () => {
    expect(scriptLang("དབུ་མའི་རྒྱུགས་དྲི་ཚོད་ཀྱི། (དཔེ་ཡ)")).toBe("bo");
    expect(scriptLang("Geshe exam: དབུ་མ་འཇུག་པ།")).toBe("bo");
  });

  it("leaves other text unmarked", () => {
    expect(scriptLang("Madhyamaka exam")).toBeUndefined();
    expect(scriptLang("The term དབུ་མ in Chandrakirti's commentary on Nagarjuna")).toBeUndefined();
    expect(scriptLang("中观")).toBeUndefined();
    expect(scriptLang("")).toBeUndefined();
    expect(scriptLang(null)).toBeUndefined();
  });
});
