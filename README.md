# dsh-session-finder

> **Deprecated**: This plugin has been merged into **[dsh-session-manager](https://github.com/caticat/dsh-session-manager)** (unified session & workspace finder, alphabetical sidebar ordering, permanent deletion, and workspace archive hiding) and will no longer receive updates. Please uninstall `dsh-session-finder` and switch to `github:caticat/dsh-session-manager`.

English | [中文](README.zh.md)

A quick session search overlay plugin for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/deepseek-harness) with a persistent VSCode-style **Archived** toggle right inside the search box.

![Session finder overlay showing multi-term search and inline archived toggle](assets/screenshot-1.png)

## Features

- **Inline "Archived" binary toggle (`Alt+A` / `⌥A`)**: Decoupled from the sidebar's view filter. Toggle it at any time to immediately refresh current search results (including with a query already typed). The toggle state persists in `localStorage` across searches and restarts.
- **Space-separated multi-term search**: Type multiple words separated by spaces (e.g. `redis timeout`) to match across session title, workspace name, session ID, and message body (all terms required, order-independent).
- **Relevance + active-first + recency ranking with precise updated time**: Matches rank by tier (exact title > title contains all terms > cross-field > workspace/ID > body-only), prioritizing active sessions over archived ones within the same tier, then newest `updatedAt`. Each row shows a compact timestamp with `HH:mm` (hover for full `YYYY-MM-DD HH:mm`).
- **One-click unarchive & open**: Clicking or pressing `Enter` on an archived result automatically unarchives it and opens the session.
- **Zero-conflict coexistence & optional `Ctrl+K` takeover**:
  - Opens via `Ctrl+Shift+K` (`Cmd+Shift+K` on macOS) or the compact search button beside **New Session** in the sidebar.
  - On Desktop, the footer provides a one-click **Use Ctrl+K / Restore Ctrl+K** toggle (checks for third-party shortcut conflicts before rebinding).

## Install

### From GitHub (DSH CLI)

```sh
dsh plugin --profile web add github:caticat/dsh-session-finder
```

### In DSH Desktop

Open **Plugins → Add plugin**, and install from `github:caticat/dsh-session-finder` (or a local clone directory).

## Compatibility

- Tested on DeepSeek Harness `0.2.2-rc.5` (`engines.dsh`: `>=0.2.2-rc.1 <0.3.0`).
- Pure client UI bundle (`dsh.bundle` + `dsh.client`), zero runtime npm dependencies, no external network calls.

## License

[MIT](LICENSE)
