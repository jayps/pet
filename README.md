# Pet

A desktop pet that manages your Claude agents. It sits on top of your windows, starts agents when you ask, and tells you when one needs you.

## Requirements

- Node 24 (what it is built and tested with).
- [Claude Code](https://claude.com/claude-code) installed and signed in. The app does not ship its own copy: agents run on the installed one and its sign-in, and pick up the same MCP servers and claude.ai connectors you already have. If it is missing, setup offers to install it.

## Run

```sh
npm install
npm start
```

The first run asks you to choose a pet, name it and pick the project folders it may start agents in.

- Click the pet to talk to it. Drag it to move it. Right-click it, or use the tray icon, for the menu.
- `Cmd/Ctrl+Shift+Space` opens the chat from anywhere.
- On Linux the app runs under X11 (or XWayland), because Wayland does not let a window stay on top or place itself.

## Package

```sh
npm run dist
```

This builds an installer for the machine it runs on and writes it to `release/`: `Pet-<version>-mac-<arch>.dmg` on a Mac, `Pet-<version>-win-x64.exe` on Windows. Local builds are not code-signed, so Gatekeeper and SmartScreen will warn about them.

## Release

Releases are automated: commits on `main` follow [Conventional Commits](https://www.conventionalcommits.org/) (`fix:`, `feat:`, `feat!:`), release-please keeps a release PR up to date, and merging it tags the version and publishes macOS and Windows installers to a GitHub release. See [docs/RELEASING.md](docs/RELEASING.md) for the details, the repository settings and the optional signing secrets.

## Develop

```sh
npm test          # unit tests
npm run typecheck
npm run build     # bundles into dist/
```

`dist/ui/gallery.html` shows every pet in every pose; serve `dist/ui` with any static file server to open it.

- `src/main` — the Electron main process: the window, tray, and the agents (`manager.ts` is the pet's own Claude session, `workers.ts` runs the agents it starts).
- `src/renderer` — the pet window and setup page. Pets are SVG rigs in `src/renderer/pets`; their poses and animations are in `static/pet.css`.
