import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { preview, nextDate, minor } from "../lib/split.js";
describe("expense previews", () => {
  it("keeps decimal entry in minor units", () => {
    assert.deepEqual(minor("0.29"), 29);
    assert.deepEqual(minor("999999999.99"), 99999999999);
    for (const bad of ["-1", ".123", "1e2", "Infinity", "", "9007199254740992"])
      assert.ok(Number.isNaN(minor(bad)));
  });
  it("matches the server’s remainder policy for every method", () => {
    for (const [type, values, expected] of [
      ["equal", [0, 0, 0], [335, 333, 333]],
      ["percentage", [50, 25, 25], [501, 250, 250]],
      ["exact", [5.01, 3, 2], [501, 300, 200]],
      ["shares", [1, 2, 3], [168, 333, 500]],
    ]) {
      assert.deepEqual(
        preview(
          1001,
          type,
          values.map((value) => ({ value })),
        ).parts,
        expected,
      );
    }
    assert.ok(preview(1001, "exact", [{ value: 10 }]).error);
    assert.ok(preview(1001, "equal", []).error);
  });
  it("does not drop exact cents from decimal ratios", () => {
    for (const [type, values] of [
      ["shares", [71, 29]],
      ["shares", [0.71, 0.29]],
      ["percentage", [71, 29]],
    ]) {
      assert.deepEqual(
        preview(
          100,
          type,
          values.map((value) => ({ value })),
        ).parts,
        [71, 29],
      );
    }
    assert.deepEqual(preview(300, "shares", [{ value: 0.2 }, { value: 0.1 }]).parts, [200, 100]);
  });
  it("handles month ends", () =>
    assert.deepEqual(nextDate("2028-01-31", "monthly", 1), "2028-02-29"));
});
