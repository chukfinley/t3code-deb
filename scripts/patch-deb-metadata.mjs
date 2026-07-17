#!/usr/bin/env node
// Adds the two fields electron-builder's deb target (FpmTarget) requires and
// upstream's build script omits, because upstream ships AppImage only:
//
//   homepage    -> Debian control "Homepage:"
//   maintainer  -> Debian control "Maintainer:"; FpmTarget otherwise derives it
//                  from `author`, which carries no email address, and fails.
//
// Run against a clean upstream checkout. Idempotent via markers, and it exits
// non-zero when an anchor is gone so a refactor upstream surfaces as a loud
// build failure instead of a silently unpatched (broken) package.

import { readFileSync, writeFileSync } from "node:fs";

const FILE = "scripts/build-desktop-artifact.ts";
const MARKER = "/* t3code-deb: injected */";

const HOMEPAGE = process.env.DEB_HOMEPAGE ?? "https://github.com/pingdotgg/t3code";
const MAINTAINER = process.env.DEB_MAINTAINER ?? "T3 Code Community Builds <noreply@github.com>";

const patches = [
  {
    name: "homepage",
    anchor: 'description: "T3 Code desktop build",',
    insert: `\n    homepage: ${JSON.stringify(HOMEPAGE)}, ${MARKER}`,
  },
  {
    name: "maintainer",
    anchor: '      executableName: "t3code",',
    insert: `\n      maintainer: ${JSON.stringify(MAINTAINER)}, ${MARKER}`,
  },
];

let src = readFileSync(FILE, "utf8");

if (src.includes(MARKER)) {
  console.log("already patched, skipping");
  process.exit(0);
}

for (const { name, anchor, insert } of patches) {
  const hits = src.split(anchor).length - 1;
  if (hits !== 1) {
    console.error(
      `ERROR: anchor for '${name}' matched ${hits} times in ${FILE}, expected exactly 1.\n` +
        `Upstream restructured the build script — update scripts/patch-deb-metadata.mjs.`,
    );
    process.exit(1);
  }
  src = src.replace(anchor, anchor + insert);
}

// The staged package.json is typed, so the new key needs a matching field.
const IFACE_ANCHOR = "  readonly description: string;";
if (!src.includes(IFACE_ANCHOR)) {
  console.error(`ERROR: StagePackageJson interface anchor not found in ${FILE}.`);
  process.exit(1);
}
src = src.replace(IFACE_ANCHOR, `${IFACE_ANCHOR}\n  readonly homepage: string; ${MARKER}`);

writeFileSync(FILE, src);
console.log(`patched ${FILE}: homepage=${HOMEPAGE} maintainer=${MAINTAINER}`);
