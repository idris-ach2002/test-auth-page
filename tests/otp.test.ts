import { describe, expect, test } from "bun:test";
import { editCode, emptyCode, pasteCode } from "../src/components/auth/otp";

describe("six-digit verification", () => {
  test("a complete paste replaces the code from any cell", () => {
    for (let index = 0; index < 6; index++) {
      expect(pasteCode(emptyCode(), index, "12 34-56")?.digits.join("")).toBe("123456");
    }
  });
  test("leading zero is preserved", () => {
    expect(pasteCode(emptyCode(), 5, "012345")?.digits.join("")).toBe("012345");
  });
  test("typing advances and clearing stays in the same cell", () => {
    expect(editCode(emptyCode(), 2, "7")).toEqual({ digits: ["", "", "7", "", "", ""], focus: 3 });
    expect(editCode(["", "", "7", "", "", ""], 2, "")).toEqual({ digits: emptyCode(), focus: 2 });
  });
  test("partial paste fills remaining cells without overflowing", () => {
    expect(pasteCode(emptyCode(), 4, "987")?.digits).toEqual(["", "", "", "", "9", "8"]);
  });
  test("non-numeric paste is ignored", () => {
    expect(pasteCode(emptyCode(), 0, "abc")).toBeNull();
  });
});
