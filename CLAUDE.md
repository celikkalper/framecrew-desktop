# FrameCrew Desktop

Electron + TypeScript app that shows the office of a `celikkalper/framecrew` folder in its own window. The office is not copied or rewritten here.

## Rules

- Talk to Alper in Turkish. Screen texts are Turkish and English (`src/shared/strings.ts`); names in code and files are English.
- Both projects are developed from here (Alper, 27 December 2026): this app, and the office with its agents in `../framecrew`, a clone of `celikkalper/framecrew`. Follow that repository's own `CLAUDE.md` and `CONTRIBUTING.md`. Pull it before every change, because another chat may have worked on it. Each repository gets its own commits; do not copy the office into this one. A push or release of either needs Alper's yes.
- Never change anything in Alper's own office folders, and never close his running office. Try things on a separate clone.
- Commits carry Alper's identity. Ask before every release or push of a release; never rewrite pushed commits.
- No passwords, keys or tokens in any file. The app never reads `~/.channel-office/`.
- The window keeps `contextIsolation` and `sandbox` on and `nodeIntegration` off, and opens only the office's own `127.0.0.1` address; other links go to the browser. Commands come from a fixed list; text from a page never becomes part of one.
- The chat runs the user's own unchanged `claude` or `agy`. Never offer a sign-in, read their credentials or send them anything the user did not type.
- The look follows the office: small buttons, Tailwind, shadcn/ui.

## Stages

1a trial (window, tray, quit question, approval notification) → Alper approves → 1b installer, first-run setup, several folders, updates, settings → 1c Mac and Linux → 2 chat inside the app. Alper moved the chat panel with Claude Code and Antigravity (0.3.0) before 1c; on 27 December 2026 he asked for the Mac app; Codex and Linux come later. Do not start a stage before Alper approved the one before.

## Code

- `src/main/officeProcess.ts` finds, opens and closes the office; `officeEvents.ts` follows `/live`; `officeConnection.ts` is one folder of the list; `officeWindow.ts` is the main window, a `BaseWindow` with two views (office and chat), and `pages.ts` holds the limits of every page; `index.ts` ties them together.
- `requirements.ts` and `officeInstaller.ts` set up a new office (`installProgress.ts` knows how far it is), `officeUpdater.ts` runs the office's own `npm run update` (which from 1.27.0 on also brings the agent files), `update()` in `index.ts` is the one Update button (office first, then app), `appUpdater.ts` updates the app from GitHub releases.
- `chatTools.ts` finds the two tools and holds their fixed commands, `chatSessions.ts` runs them with node-pty, `ChatScreen.tsx` and `ChatTerminal.tsx` show them with xterm. `window.chat` exists only on the app's own `#chat` page, and the main process checks the sender.
- `ChatBox.tsx` is the box under the terminal and `chatSend.ts` its rule: Enter is pressed only after the text has appeared in the tool, because an Enter during a question would approve it. The tool's own screen stays; no chat screen of our own for Claude until Anthropic has said that a subscription may be used that way.
- `src/shared/commands.ts` holds the office's commands for the buttons, worded as in the "Commands" table of `../framecrew/CLAUDE.md` (a test compares them when that folder is there): add a new command of the office here too. A button only writes into the box; sending stays the user's own press. `officeFiles.ts` finds the folders for the Files menu.
- Below 1024 px the office switches to its phone layout and its top row goes behind "Menü"; the chat panel has its own close button for that.
- `RulesSection.tsx` and `officeRules.ts` show the office's `/rules` (1.27.0): built-in rules to read, the user's own to write. The rules and their Turkish and English summaries belong to the office (`setup/rule-summaries.json`): change a summary there whenever an agent file changes.
- `VaultSection.tsx` and `officeVault.ts` choose the office's Obsidian vault through its `/obsidian` (1.30.0). The office does the syncing, of the user's own rules too; the app only picks the folder in a dialog of the main process and asks before notes of two offices could mix.
- `src/preload/officeBar.ts` puts Chat, Files, Settings and Offices into the top row of the office page and hides what the app's settings have instead: the office's language and theme switches, its version and its own notice of a new version (`#new-version`). New versions are a red number on Settings (`waitingUpdates`), also on the "Menü" button of a narrow window. Alper wants this row short (27 December 2026): put new things into Settings or the chat panel first. It relies on `header #menu`, the lucide sun and moon icons and the TR/EN toggle group; when `#menu` is missing, the menu bar is shown instead. The page's scripts get no bridge.
- On Windows – hides the window into the tray and X quits after a question (Alper, 27 December 2026). A page that changes while the window is minimized stays blank until its view is hidden and shown again (`paint()` in `officeWindow.ts`).
- The browser is kept closed with `BROWSER=none` (see `startEnvironment`). `--no-browser` is passed too, for when the office supports it.
- Mac: `platform.ts` says where it differs. Apps opened from Finder have hardly any search path, so `refreshPath()` asks the user's shell for it before anything starts. The menu needs its Edit part, or copy and paste do nothing. The app is signed without a certificate (`identity: '-'`), so it cannot replace itself: `appUpdater.ts` only announces a version (`available`). It can be built only on a Mac: the `mac` job of `ci.yml` does it on every push and opens a fresh office in it (`test/macSmoke.mjs`).
- `npm run dev`, `npm start`, `npm test`, `npm run typecheck`, `npm run installer`.
- A pushed `v*` tag builds a draft release (`.github/workflows/release.yml`). Pushing a tag and publishing the draft both need Alper's yes.
