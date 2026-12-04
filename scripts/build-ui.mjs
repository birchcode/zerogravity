import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');

function findBun() {
  for (const p of [path.join(os.homedir(), '.bun', 'bin', 'bun'), '/opt/homebrew/bin/bun', '/usr/local/bin/bun']) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const BUN = findBun();
const ESBUILD = path.join(ROOT, 'node_modules', '.bin', 'esbuild');

function bundleJs(entryFile) {
  if (BUN) {
    const out = execFileSync(
      BUN,
      ['build', entryFile, '--target=browser', '--format=esm', '--minify'],
      { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 },
    );
    return out.toString('utf8');
  }
  const out = execFileSync(
    ESBUILD,
    [entryFile, '--bundle', '--format=esm', '--platform=browser', '--minify'],
    { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 },
  );
  return out.toString('utf8');
}

function buildHtml({ title, css, js, includePwa = false }) {
  const safeJs = js.replace(/<\/script/gi, '<\\/script');
  const pwaHead = includePwa
    ? `
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="icon" type="image/svg+xml" href="/icon.svg">
  <link rel="apple-touch-icon" href="/icon.svg">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="ZeroGravity">
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
  <meta name="theme-color" content="#131314" media="(prefers-color-scheme: dark)">`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="light dark">
  <script>try{var s=localStorage.getItem("color-scheme");if(s==="light"||s==="dark"){document.querySelector('meta[name="color-scheme"]').content=s;document.documentElement.dataset.scheme=s;}}catch(e){}</script>${pwaHead}
  <title>${title}</title>
  <style>${css}</style>
</head>
<body>
  <div id="root"></div>
  <script type="module">${safeJs}</script>
</body>
</html>`;
}

fs.mkdirSync(DIST, { recursive: true });
const css = fs.readFileSync(path.join(ROOT, 'ui', 'styles.css'), 'utf8');

const webJs = bundleJs(path.join(ROOT, 'ui', 'web-entry.mjs'));
const webHtml = buildHtml({ title: 'ZeroGravity', css, js: webJs, includePwa: true });
fs.writeFileSync(path.join(DIST, 'web.html'), webHtml);

const mcpJs = bundleJs(path.join(ROOT, 'ui', 'mcp-entry.mjs'));
const mcpHtml = buildHtml({ title: 'ZeroGravity', css, js: mcpJs, includePwa: false });
fs.writeFileSync(path.join(DIST, 'mcp-app.html'), mcpHtml);

console.log(
  `Built dist/web.html (${Math.round(webHtml.length / 1024)} KB) and dist/mcp-app.html (${Math.round(mcpHtml.length / 1024)} KB)`,
);
