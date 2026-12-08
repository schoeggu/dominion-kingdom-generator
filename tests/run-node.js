/**
 * Node.js CLI runner for the shared Dominion Kingdom Generator test suite.
 * Usage: node tests/run-node.js
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");

// Minimal in-memory localStorage polyfill for Node
function createMemoryStorage() {
  const store = new Map();
  return {
    getItem(k) { return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { store.set(String(k), String(v)); },
    removeItem(k) { store.delete(k); },
    clear() { store.clear(); }
  };
}

const sandbox = {
  window: {},
  localStorage: createMemoryStorage(),
  console
};
sandbox.window.localStorage = sandbox.localStorage;
vm.createContext(sandbox);

const scripts = [
  "js/data/dominion-data.js",
  "js/i18n.js",
  "js/components.js",
  "js/generator.js",
  "js/storage.js",
  "tests/suite.js"
];

for (const rel of scripts) {
  const full = path.join(ROOT, rel);
  vm.runInContext(fs.readFileSync(full, "utf8"), sandbox, { filename: rel });
}

const result = sandbox.window.DOMINION_TESTS.runAll();

for (const suite of result.suites) {
  console.log(`\n${suite.name}`);
  for (const t of suite.tests) {
    if (t.pass) {
      console.log(`  PASS  ${t.name}`);
    } else {
      console.error(`  FAIL  ${t.name}\n        ${t.error}`);
    }
  }
}

console.log(`\nTotal: ${result.passed}/${result.total} passed (${result.failed} failed)`);
if (result.failed > 0) process.exit(1);
