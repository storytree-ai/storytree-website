# storytree.dev

The website: its source (`src/`), tests (`src/**/*.test.*`), capture scripts (`testing/`, `shorts/`) and build. Its plan is
the library project `storytree-website` (`.storytree/project.json`).

It builds against storytree's own source, the git submodule in `storytree/`, pinned to a commit (ADR-1171). The pnpm
workspace includes the storytree packages the site reaches (`pnpm-workspace.yaml`), and the site imports only what their
`exports` declare. Picking up storytree changes is a deliberate commit that moves the pin:

```sh
git -C storytree fetch origin main && git -C storytree checkout <commit>
pnpm install && pnpm typecheck && pnpm test && pnpm build
git add storytree pnpm-lock.yaml && git commit -m "storytree moves to <commit>"
```

```sh
git clone --recurse-submodules <this repository>   # or: git submodule update --init
pnpm install
pnpm typecheck
pnpm test          # node:test through tsx (test.mjs)
pnpm build         # into dist/
```

The saved maps (`src/forest-snapshot.json`, `src/shop-snapshot.json` and the stills in `public/`) are kept as they are:
nothing here reads a storytree library (ADR-1636 in storytree's library). A later update is made by hand, and no fresh
picture is published until a way to strip private details exists again (see FOREST.md).

Publishing: each push to main that CI passes runs **Publish website** (`.github/workflows/website.yml`), which builds
the site and uploads it to the here.now site behind storytree.dev and storytree.dev/staging, when anything but this
repository's Markdown notes changed since the commit the live site names (`src/publish-source.ts`, contract 4.3). Its
Google publishing identity is storytree's `infra/website-publish`; until the repository variables
`WEBSITE_WIF_PROVIDER` and `WEBSITE_SERVICE_ACCOUNT` are set, the publish step says it skipped.
