import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { money } from "../lib/format.js";
describe("money formatter", () => {
  it("formats minor units without floating point drift", () =>
    assert.ok(money(12345, "INR").includes("123.45")));
});
