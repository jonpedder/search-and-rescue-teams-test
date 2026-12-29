"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const app = path.join(__dirname, "../app");
const helper = fs.readFileSync(path.join(app, "bookmarks.js"), "utf8");
const planning = fs.readFileSync(path.join(app, "index.html"), "utf8");
const operations = fs.readFileSync(path.join(app, "operations.html"), "utf8");

for (const [name, html, key] of [
  ["Planning", planning, "sar.bookmarks.planning.v1"],
  ["Operations", operations, "sar.bookmarks.operations.v1"]
]) {
  assert.match(html, /https:\/\/js\.arcgis\.com\/5\.0\//, `${name} loads the ArcGIS Maps SDK 5.0 components`);
  assert.doesNotMatch(html, /esri\/widgets\/Bookmarks/, `${name} no longer loads the deprecated Bookmarks widget`);
  assert.match(html, /@arcgis\/core\/webmap\/Bookmark\.js/, `${name} loads the ArcGIS Bookmark class`);
  assert.match(html, /SARBookmarks\.init\(/, `${name} initializes persistent bookmarks`);
  assert.ok(html.includes(`storageKey:"${key}"`), `${name} uses its scoped localStorage key`);
  assert.match(html, /SARBookmarks\.init\(\{[^}]*group:/, `${name} keeps bookmarks in the existing Expand tool stack`);
  assert.match(html, /goToOverride[\s\S]{0,300}zoom:\s*16/, `${name} preserves address-search point zoom behavior`);
}
assert.match(helper, /createElement\("arcgis-bookmarks"\)/);
assert.match(helper, /createElement\("arcgis-expand"\)/);
for (const editing of ["showAddBookmarkButton", "showEditBookmarkButton", "dragEnabled"]) assert.match(helper, new RegExp(editing + ":\\s*true"), "bookmarks stay editable");
assert.match(helper, /hideTime:\s*true/);
assert.doesNotMatch(helper, /editingEnabled|visibleElements|\.watch\("/, "deprecated Bookmarks widget APIs are not used");
assert.match(helper, /collection\.on\("change"/);
assert.match(helper, /reactiveUtils\.watch\(function \(\) \{ return bookmark\.name; \}/);
assert.match(helper, /reactiveUtils\.watch\(function \(\) \{ return bookmark\.viewpoint; \}/);
assert.match(helper, /Bookmark\.fromJSON/);
assert.doesNotMatch(helper, /thumbnail/);

const sandbox = { window: { setTimeout, clearTimeout }, console: { warn() {} } };
vm.runInNewContext(helper, sandbox);
const api = sandbox.window.SARBookmarks;
const viewpoint = { targetGeometry: { type: "point", x: -118, y: 34, spatialReference: { wkid: 4326 } }, scale: 25000 };
const storage = {
  value: JSON.stringify({ version: 1, bookmarks: [
    { name: "  Command\u0000 view  ", viewpoint },
    { name: "Missing viewpoint" },
    { name: "Oversized", viewpoint: { value: "x".repeat(50001) } }
  ] }),
  getItem() { return this.value; }
};
const restored = api.storedEntries(storage, "test");
assert.strictEqual(restored.length, 1);
assert.strictEqual(restored[0].name, "Command  view");
assert.deepStrictEqual(JSON.parse(JSON.stringify(restored[0].viewpoint)), viewpoint);
storage.value = "{not json";
assert.deepStrictEqual(Array.from(api.storedEntries(storage, "test")), []);
storage.value = JSON.stringify([{ name: "Legacy", viewpoint }]);
assert.strictEqual(api.storedEntries(storage, "test")[0].name, "Legacy");
console.log("ok  editable Planning and Operations bookmarks are safely scoped and restorable");
