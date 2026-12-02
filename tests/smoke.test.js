const test = require("node:test");
const assert = require("node:assert/strict");

test("project package metadata is valid", () => {
  const pkg = require("../package.json");
  assert.equal(pkg.name, "stan-wifi-backend");
  assert.ok(pkg.scripts.start);
});
