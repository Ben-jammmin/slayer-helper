const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const {
  ASCII_FILES,
  SYNTAX_CHECK_FILES,
  appPath,
  toAppRelative
} = require("./test-utils.cjs");

const node = process.execPath;
const commands = [
  ...SYNTAX_CHECK_FILES.map((file) => [`Syntax ${toAppRelative(file)}`, node, ["--check", file]]),
  ["Data integrity", node, [appPath("tests", "check-slayer-data.cjs")]],
  ["Static assets", node, [appPath("tests", "check-static-assets.cjs")]],
  ["JSON snapshots", node, [appPath("tests", "check-json-snapshots.cjs")]],
  ["Module suite", node, [appPath("tests", "test-slayer-modules.cjs")]],
  ["Behavior suite", node, [appPath("tests", "test-slayer-app.cjs")]]
];

let failed = false;
for (const [label, command, args] of commands) {
  console.log(`\n== ${label} ==`);
  const result = spawnSync(command, args, { stdio: "inherit" });
  if (result.status !== 0) {
    failed = true;
  }
}

console.log("\n== ASCII scan ==");
const nonAscii = [];
for (const file of ASCII_FILES) {
  const text = fs.readFileSync(file, "utf8");
  [...text].forEach((char, index) => {
    if (char.charCodeAt(0) > 127) {
      nonAscii.push({ file, index, char });
    }
  });
}

if (nonAscii.length) {
  failed = true;
  console.error(JSON.stringify(nonAscii.slice(0, 20), null, 2));
} else {
  console.log("PASS no non-ASCII characters");
}

if (failed) {
  process.exitCode = 1;
} else {
  console.log("\nAll checks passed.");
}
