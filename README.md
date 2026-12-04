# ZeroGravity

**Everything your agents make, as a live visual feed.**

ZeroGravity is a live visual companion server and embedded Google Antigravity sidebar app that watches Antigravity's generated media (images, diagnostic renders, videos, and audio) across all threads and projects — viewable inside Antigravity or from your phone over local Wi-Fi or a PIN-protected Cloudflare Tunnel.

**[Watch the film & one-pager →](https://birchcode.github.io/zerogravity/)**

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/birchcode/zerogravity/main/install.sh | bash
```

Requires **Git** and **Node.js 22.5+** (for built-in `node:sqlite`). On macOS, the installer also registers an always-on `LaunchAgent` (`com.zerogravity.server`) so the feed and Cloudflare Tunnel stay alive across Antigravity restarts.

## Features
- **Live FSEvents Watcher & Fast SQLite Index**: Watches `~/.gemini/antigravity/brain` incrementally using Node's built-in `node:sqlite`, joining project names, thread titles, subagent labels, and live running indicators.
- **Feed + Grid + Contained Full-Screen Viewer**: Groups burst generations into swipeable multi-image posts, with toggleable Grid mode, full-screen variation swiping, native macOS right-click Copy & Save, and inline `Show N new posts` live updates.
- **Audio, Video & Images**: Cached JPEG thumbnails (`sips`/`ffmpeg`), HTTP `Range` streaming, muted auto-play videos, and interactive audio waveforms.
- **Reply to Any Thread**: Open any post's thread view and send or queue messages back into Antigravity via the bundled Thread Bridge sidecar.
- **Local Wi-Fi & Persistent Cloudflare Tunnel**: Built-in QR codes for instant phone browsing on Wi-Fi, plus one-click PIN-protected Cloudflare Quick Tunnel (`trycloudflare.com`) or custom Named Tunnel (`CLOUDFLARE_TUNNEL_TOKEN`).
- **Embedded Antigravity Sidebar Plugin**: Packaged as an Antigravity MCP App plugin with both left-sidebar (`global`) and conversation side-pane (`aux_pane`) entrypoints.

## Commands
```bash
npm run build           # Rebuild single-file web & MCP App HTML bundles
npm start               # Run companion server on http://0.0.0.0:4242
npm run tunnel          # Run companion server + start Cloudflare Quick Tunnel
npm run install-plugin  # Install/update ~/.gemini/config/plugins/zerogravity
```

## Environment Variables
- `ZEROGRAVITY_PORT` (default `4242`)
- `ZEROGRAVITY_ACCESS_KEY` (override remote PIN for Cloudflare Tunnel access)
- `CLOUDFLARE_TUNNEL_TOKEN` & `CLOUDFLARE_PUBLIC_URL` (optional named Cloudflare Tunnel)
