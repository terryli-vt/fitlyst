import { describe, it, expect } from "vitest";
import {
  heightToCm,
  weightToKg,
  CM_PER_INCH,
  CM_PER_FOOT,
  KG_PER_LB,
} from "./units";

describe("heightToCm", () => {
  it("passes through cm values", () => {
    expect(heightToCm("175", "cm")).toBe(175);
  });

  it("converts feet + inches to cm", () => {
    // 5'10" = 5 * 30.48 + 10 * 2.54 = 152.4 + 25.4 = 177.8
    expect(heightToCm("5", "ft", "10")).toBeCloseTo(177.8);
  });

  it("converts feet only (no inches)", () => {
    expect(heightToCm("6", "ft")).toBeCloseTo(6 * CM_PER_FOOT);
  });

  it("converts feet with explicit 0 inches", () => {
    expect(heightToCm("6", "ft", "0")).toBeCloseTo(6 * CM_PER_FOOT);
  });

  it("returns 0 for empty string", () => {
    expect(heightToCm("", "cm")).toBe(0);
  });

  it("returns 0 for non-numeric input", () => {
    expect(heightToCm("abc", "cm")).toBe(0);
  });

  it("returns 0 for non-numeric ft input", () => {
    expect(heightToCm("abc", "ft", "xyz")).toBe(0);
  });

  it("handles decimal cm values", () => {
    expect(heightToCm("170.5", "cm")).toBe(170.5);
  });

  it("handles decimal feet and inches", () => {
    const expected = 5.5 * CM_PER_FOOT + 3.5 * CM_PER_INCH;
    expect(heightToCm("5.5", "ft", "3.5")).toBeCloseTo(expected);
  });

  it("returns 0 for zero value in cm", () => {
    expect(heightToCm("0", "cm")).toBe(0);
  });

  it("returns 0 for zero feet and zero inches", () => {
    expect(heightToCm("0", "ft", "0")).toBe(0);
  });

  it("allows negative values (no validation)", () => {
    expect(heightToCm("-5", "cm")).toBe(-5);
  });

  it("allows negative feet (no validation)", () => {
    expect(heightToCm("-5", "ft")).toBeCloseTo(-5 * CM_PER_FOOT);
  });
});

describe("weightToKg", () => {
  it("passes through kg values", () => {
    expect(weightToKg("70", "kg")).toBe(70);
  });

  it("converts lb to kg", () => {
    expect(weightToKg("154", "lb")).toBeCloseTo(154 * KG_PER_LB);
  });

  it("returns 0 for empty string", () => {
    expect(weightToKg("", "kg")).toBe(0);
  });

  it("returns 0 for non-numeric input", () => {
    expect(weightToKg("abc", "lb")).toBe(0);
  });

  it("handles decimal values", () => {
    expect(weightToKg("70.5", "kg")).toBe(70.5);
  });

  it("converts decimal lb to kg", () => {
    expect(weightToKg("154.5", "lb")).toBeCloseTo(154.5 * KG_PER_LB);
  });

  it("returns 0 for zero kg", () => {
    expect(weightToKg("0", "kg")).toBe(0);
  });

  it("returns 0 for zero lb", () => {
    expect(weightToKg("0", "lb")).toBe(0);
  });

  it("allows negative values (no validation)", () => {
    expect(weightToKg("-10", "kg")).toBe(-10);
  });

  it("allows negative lb (no validation)", () => {
    expect(weightToKg("-10", "lb")).toBeCloseTo(-10 * KG_PER_LB);
  });
});
