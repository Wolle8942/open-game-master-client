// The table screen (src/main/window.ts openTableScreen): the TV's own window,
// beside the table and never in its place, also on a computer with one
// display, where it used to cover the whole screen, title bar and all.
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const Module = require("node:module");
const { tablePlace } = require("../dist/main/table-window.js");

const one = { id: 1, bounds: { x: 0, y: 0, width: 1920, height: 1080 }, workArea: { x: 0, y: 0, width: 1920, height: 1040 } };
const tv = { id: 2, bounds: { x: 1920, y: 0, width: 3840, height: 2160 }, workArea: { x: 1920, y: 0, width: 3840, height: 2160 } };

const opened = [];
class FakeWindow extends EventEmitter {
  webContents = new EventEmitter();
  loads = [];
  focused = 0;
  minimized = false;
  constructor(options) {
    super();
    this.options = options;
    opened.push(this);
  }
  loadFile(_file, { search }) {
    this.loads.push(search);
    return Promise.resolve();
  }
  isDestroyed() { return false; }
  isMinimized() { return this.minimized; }
  restore() { this.minimized = false; }
  focus() { this.focused += 1; }
  show() {}
}
let displays = [one];
const electron = {
  BrowserWindow: FakeWindow,
  screen: { getAllDisplays: () => displays, getPrimaryDisplay: () => one, getDisplayMatching: () => one },
};
const originalLoad = Module._load;
Module._load = function (request, parent, isMain) {
  if (request === "electron") return electron;
  if (parent?.filename.endsWith("window.js") && request === "./app-icon") return { appIconPath: () => "" };
  if (parent?.filename.endsWith("window.js") && request === "./bluetooth") return { autoConfirmBluetoothPairing() {}, wireBluetoothChooser() {} };
  if (parent?.filename.endsWith("window.js") && request === "./session-cookies") return { isShellCookieWrite: () => false };
  return originalLoad.call(this, request, parent, isMain);
};
let ShellWindow;
try {
  ({ ShellWindow } = require("../dist/main/window.js"));
} finally {
  Module._load = originalLoad;
}

test("on the only display it is a smaller window inside the desktop", () => {
  const { bounds, fullscreen } = tablePlace([one], one);
  assert.equal(fullscreen, false);
  assert.ok(bounds.width < one.workArea.width && bounds.height < one.workArea.height);
  assert.ok(bounds.x > 0 && bounds.y > 0, "the table and its title bar stay in sight");
  assert.ok(bounds.x + bounds.width <= 1920 && bounds.y + bounds.height <= 1040);
});

test("a second display is filled, whichever of the two the table is on", () => {
  assert.deepEqual(tablePlace([one, tv], one), { bounds: tv.bounds, fullscreen: true });
  assert.deepEqual(tablePlace([one, tv], tv), { bounds: one.bounds, fullscreen: true });
});

test("it opens beside the table, comes forward when asked again and follows the campaign", () => {
  displays = [one];
  const win = new ShellWindow();
  assert.equal(win.openTableScreen("local", ""), false);
  assert.equal(win.openTableScreen("local", "a"), true);
  assert.equal(opened.length, 1);
  const [table] = opened;
  assert.equal(table.options.fullscreen, false);
  assert.ok(table.options.width < 1920);
  assert.notEqual(table.options.frame, false, "a title bar to drag it by");
  table.minimized = true;
  assert.equal(win.openTableScreen("local", "a"), true);
  assert.equal(table.minimized, false);
  assert.equal(table.focused, 1);
  assert.equal(table.loads.length, 1, "the same table is not loaded again");
  win.openTableScreen("local", "b");
  assert.equal(opened.length, 1);
  assert.match(table.loads.at(-1), /campaign=b/);
  table.emit("closed");
  win.openTableScreen("local", "a");
  assert.equal(opened.length, 2);
});
