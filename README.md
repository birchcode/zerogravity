# ZeroGravity

**Everything your Google Antigravity agents make, as a live visual feed.**

**[Watch the film & one-pager →](https://birchcode.github.io/zerogravity/)**

## Quick Install

```bash
curl -fsSL https://raw.githubusercontent.com/birchcode/zerogravity/main/install.sh | bash
```

Requires **Git** and **Node.js 22.5+** (`node:sqlite`). On macOS, the installer registers the Antigravity sidebar/side-pane plugin, Thread Bridge sidecar, and an always-on `LaunchAgent` (`com.zerogravity.server`) on port `4242`.

---

## Right Side-Pane Companion in Antigravity
Keep ZeroGravity pinned on the right panel beside any active conversation — watch diagnostic renders, diffs, and screenshots appear live as your agents work.

![ZeroGravity open in Antigravity's right side pane](docs/media/showcase-sidepane.jpg)

## Full-Canvas Sidebar App
Click **ZeroGravity** in Antigravity's left sidebar to browse everything across all projects in Feed or Grid mode.

![ZeroGravity selected in Antigravity's left sidebar](docs/media/showcase-sidebar-app.jpg)

## Live on Your Phone
Scan the local Wi-Fi QR code or enable a PIN-protected Cloudflare Tunnel straight from **Share** — see `Show N new posts` arrive live, swipe variations full screen, and reply directly into running threads.

![ZeroGravity mobile feed, variation viewer, and thread reply](docs/media/showcase-mobile.jpg)

---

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
