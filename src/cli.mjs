#!/usr/bin/env node
import { execFile } from 'node:child_process';
import { DEFAULT_HOST, DEFAULT_PORT, getLocalIps } from './config.mjs';
import { ZeroGravityServer } from './server.mjs';

function parseArgs(argv) {
  const opts = {
    port: DEFAULT_PORT,
    host: DEFAULT_HOST,
    tunnel: false,
    open: false,
    tunnelToken: process.env.CLOUDFLARE_TUNNEL_TOKEN || '',
    publicUrl: process.env.CLOUDFLARE_PUBLIC_URL || '',
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--port' || arg === '-p') opts.port = Number(argv[++i]);
    else if (arg === '--host') opts.host = argv[++i];
    else if (arg === '--tunnel' || arg === '-t') opts.tunnel = true;
    else if (arg === '--open' || arg === '-o') opts.open = true;
    else if (arg === '--tunnel-token') opts.tunnelToken = argv[++i];
    else if (arg === '--public-url') opts.publicUrl = argv[++i];
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const server = new ZeroGravityServer({ port: opts.port, host: opts.host });

  const shutdown = async () => {
    await server.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  const { port } = await server.start();
  const lanIp = getLocalIps()[0]?.address || '127.0.0.1';

  console.log('');
  console.log('  ZeroGravity is floating ✨');
  console.log(`  Local:      http://127.0.0.1:${port}`);
  console.log(`  Local Wi-Fi: http://${lanIp}:${port}`);
  console.log(`  Remote PIN:  ${server.auth.accessKey}`);
  console.log('');

  if (opts.open) {
    execFile('/usr/bin/open', [`http://127.0.0.1:${port}`], () => {});
  }

  if (opts.tunnel) {
    console.log('  Starting Cloudflare Tunnel…');
    const st = await server.tunnel.start({
      port,
      mode: opts.tunnelToken ? 'named' : 'quick',
      token: opts.tunnelToken,
      publicUrl: opts.publicUrl,
    });
    if (st.url) {
      console.log(`  Cloudflare:  ${st.url}`);
      console.log(`  Magic Link:  ${st.url}?key=${server.auth.accessKey}`);
    } else if (st.error) {
      console.error(`  Cloudflare error: ${st.error}`);
    }
  }
}

main().catch((err) => {
  console.error('ZeroGravity failed to start:', err);
  process.exit(1);
});
