# t3code-deb

Unofficial Debian/Ubuntu packages for [T3 Code](https://github.com/pingdotgg/t3code),
which officially ships Linux builds as AppImage only.

**[→ Download the latest `.deb`](../../releases/latest)**

```bash
sudo apt install ./T3-Code-*-amd64.deb
```

Not affiliated with T3 Tools. Packaged from unmodified upstream source.

## Why this exists

Upstream's build script can already produce a `.deb` — `--target deb` works
today. It just omits two packaging fields that electron-builder's deb target
requires:

| Field        | Why the deb target needs it                                        |
| ------------ | ------------------------------------------------------------------ |
| `homepage`   | Becomes the Debian control `Homepage:` field.                       |
| `maintainer` | Becomes `Maintainer:`. Otherwise derived from `author`, which has no email address — and the build fails. |

That is the entire delta. Adding both upstream is proposed in
[pingdotgg/t3code#298](https://github.com/pingdotgg/t3code/issues/298).
**If that lands, this repo becomes unnecessary and should be archived.**

## How it works

This repo contains no upstream code — nothing to merge, rebase, or keep in sync.
Each build:

1. Resolves the latest upstream release tag (or one you pass in).
2. Shallow-clones upstream at that tag.
3. Runs `scripts/patch-deb-metadata.mjs` to add the two fields.
4. Builds with upstream's own script and toolchain.
5. Verifies the package, then publishes it under the same tag.

A daily cron picks up new upstream releases and skips tags already built.
`workflow_dispatch` accepts an explicit tag and always rebuilds.

The patch is anchor-based and **fails loudly** if upstream restructures the
build script, rather than silently shipping an unpatched package.

## Building locally

Needs the Node version pinned in upstream's `package.json` (currently 24.x) —
an older Node fails at install.

```bash
git clone --depth 1 --branch <tag> https://github.com/pingdotgg/t3code.git
cd t3code
sudo apt-get install -y dpkg fakeroot imagemagick
node ../t3code-deb/scripts/patch-deb-metadata.mjs
pnpm install --frozen-lockfile
pnpm dist:desktop:artifact --platform linux --target deb --arch x64
# → release/T3-Code-<version>-amd64.deb
```

Override the injected values with `DEB_HOMEPAGE` and `DEB_MAINTAINER`.
