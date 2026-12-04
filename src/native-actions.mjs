import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const MAC_COPY_IMAGE_JXA = `
ObjC.import("AppKit");
ObjC.import("Foundation");

function run(argv) {
  var filePath = argv[0];
  var lower = String(filePath || "").toLowerCase();
  var nsPath = $(filePath);
  var img = $.NSImage.alloc.initWithContentsOfFile(nsPath);
  if (!img || img.isNil()) {
    throw new Error("Could not decode image");
  }
  var tiff = img.TIFFRepresentation;
  var png = null;
  if (lower.endsWith(".png")) {
    png = $.NSData.dataWithContentsOfFile(nsPath);
  } else if (tiff && !tiff.isNil()) {
    var rep = $.NSBitmapImageRep.imageRepWithData(tiff);
    if (rep && !rep.isNil()) {
      png = rep.representationUsingTypeProperties($.NSBitmapImageFileTypePNG, $({}));
    }
  }
  var pb = $.NSPasteboard.generalPasteboard;
  pb.clearContents;
  var types = [];
  if (png && !png.isNil()) types.push($.NSPasteboardTypePNG);
  if (tiff && !tiff.isNil()) types.push($.NSPasteboardTypeTIFF);
  if (types.length === 0) {
    throw new Error("No clipboard image representation available");
  }
  pb.declareTypesOwner($(types), $());
  if (png && !png.isNil()) pb.setDataForType(png, $.NSPasteboardTypePNG);
  if (tiff && !tiff.isNil()) pb.setDataForType(tiff, $.NSPasteboardTypeTIFF);
  return "ok";
}
`;

const MAC_SAVE_PANEL_JXA = `
ObjC.import("AppKit");
ObjC.import("Foundation");

function run(argv) {
  var defaultName = argv[0] || "image.png";
  var defaultDir = argv[1] || "";
  var title = argv[2] || "Save Media";

  var app = $.NSApplication.sharedApplication;
  app.setActivationPolicy($.NSApplicationActivationPolicyAccessory);

  var panel = $.NSSavePanel.savePanel;
  panel.title = $(title);
  panel.canCreateDirectories = true;
  panel.nameFieldStringValue = $(defaultName);
  if (defaultDir) {
    panel.directoryURL = $.NSURL.fileURLWithPath($(defaultDir));
  }

  app.activateIgnoringOtherApps(true);
  var response = panel.runModal;
  if (Number(response) === Number($.NSModalResponseOK) && panel.URL && !panel.URL.isNil()) {
    return JSON.stringify({ ok: true, path: ObjC.unwrap(panel.URL.path) });
  }
  return JSON.stringify({ ok: false, canceled: true });
}
`;

function sanitizeFilename(name, fallback = 'media') {
  const base = path.basename(String(name || fallback)).replace(/[\x00-\x1f/\\:*?"<>|]/g, '_').trim();
  return base || fallback;
}

function getUniqueDestination(dir, filename) {
  const safe = sanitizeFilename(filename);
  const ext = path.extname(safe);
  const stem = ext ? safe.slice(0, -ext.length) : safe;
  let candidate = path.join(dir, safe);
  let counter = 1;
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${stem} (${counter})${ext}`);
    counter += 1;
  }
  return candidate;
}

async function convertToTempPng(absPath) {
  const tmpPng = path.join(
    os.tmpdir(),
    `zerogravity-clip-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`,
  );
  // Try macOS sips first, then ffmpeg
  if (process.platform === 'darwin') {
    try {
      await execFileAsync('/usr/bin/sips', ['-s', 'format', 'png', absPath, '--out', tmpPng], {
        timeout: 10000,
      });
      if (fs.existsSync(tmpPng)) return tmpPng;
    } catch {
      // fall through to ffmpeg
    }
  }
  const ffmpegCandidates = ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', 'ffmpeg'];
  for (const bin of ffmpegCandidates) {
    if (bin !== 'ffmpeg' && !fs.existsSync(bin)) continue;
    try {
      await execFileAsync(bin, ['-y', '-i', absPath, '-frames:v', '1', tmpPng], { timeout: 12000 });
      if (fs.existsSync(tmpPng)) return tmpPng;
    } catch {
      // try next
    }
  }
  throw new Error('Could not convert image to PNG for clipboard');
}

export async function copyImageToSystemClipboard(absPath) {
  if (!absPath || !fs.existsSync(absPath)) {
    throw new Error('Image file not found');
  }

  if (process.platform === 'darwin') {
    try {
      await execFileAsync(
        '/usr/bin/osascript',
        ['-l', 'JavaScript', '-e', MAC_COPY_IMAGE_JXA, '--', absPath],
        { timeout: 12000 },
      );
      return { ok: true };
    } catch {
      // Fallback for formats NSImage couldn't decode directly (e.g. SVG/AVIF)
      const tmpPng = await convertToTempPng(absPath);
      try {
        await execFileAsync(
          '/usr/bin/osascript',
          ['-l', 'JavaScript', '-e', MAC_COPY_IMAGE_JXA, '--', tmpPng],
          { timeout: 12000 },
        );
        return { ok: true };
      } finally {
        fs.rmSync(tmpPng, { force: true });
      }
    }
  }

  if (process.platform === 'linux') {
    let pngPath = absPath;
    let tempCreated = false;
    if (!absPath.toLowerCase().endsWith('.png')) {
      pngPath = await convertToTempPng(absPath);
      tempCreated = true;
    }
    try {
      const data = fs.readFileSync(pngPath);
      const tryPipe = (cmd, args) =>
        new Promise((resolve, reject) => {
          const child = spawn(cmd, args, { stdio: ['pipe', 'ignore', 'ignore'] });
          child.on('error', reject);
          child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${cmd} failed`))));
          child.stdin.end(data);
        });
      try {
        await tryPipe('wl-copy', ['--type', 'image/png']);
        return { ok: true };
      } catch {
        await tryPipe('xclip', ['-selection', 'clipboard', '-t', 'image/png', '-i']);
        return { ok: true };
      }
    } finally {
      if (tempCreated) fs.rmSync(pngPath, { force: true });
    }
  }

  throw new Error(`Native image clipboard unsupported on ${process.platform}`);
}

export function copyTextToSystemClipboard(text) {
  const str = String(text ?? '');
  return new Promise((resolve, reject) => {
    let cmd = '/usr/bin/pbcopy';
    let args = [];
    if (process.platform === 'linux') {
      cmd = 'xclip';
      args = ['-selection', 'clipboard'];
    } else if (process.platform === 'win32') {
      cmd = 'clip';
      args = [];
    } else if (process.platform !== 'darwin') {
      reject(new Error(`Native text clipboard unsupported on ${process.platform}`));
      return;
    }
    const child = spawn(cmd, args, { stdio: ['pipe', 'ignore', 'ignore'] });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve({ ok: true });
      else reject(new Error(`${cmd} exited with code ${code}`));
    });
    child.stdin.end(str, 'utf8');
  });
}

export function saveMediaToDownloads(absPath, filename) {
  if (!absPath || !fs.existsSync(absPath)) {
    throw new Error('Media file not found');
  }
  const downloadsDir = path.join(os.homedir(), 'Downloads');
  fs.mkdirSync(downloadsDir, { recursive: true });
  const destPath = getUniqueDestination(downloadsDir, filename || path.basename(absPath));
  fs.copyFileSync(absPath, destPath);
  return {
    ok: true,
    savedPath: destPath,
    filename: path.basename(destPath),
    folder: 'Downloads',
  };
}

export async function saveMediaWithDialog(absPath, filename, mediaType = 'image') {
  if (!absPath || !fs.existsSync(absPath)) {
    throw new Error('Media file not found');
  }
  if (process.platform !== 'darwin') {
    return saveMediaToDownloads(absPath, filename);
  }

  const downloadsDir = path.join(os.homedir(), 'Downloads');
  const defaultDir = fs.existsSync(downloadsDir) ? downloadsDir : os.homedir();
  const safeName = sanitizeFilename(filename || path.basename(absPath));
  const title =
    mediaType === 'video' ? 'Save Video' : mediaType === 'audio' ? 'Save Audio' : 'Save Image';

  const { stdout } = await execFileAsync(
    '/usr/bin/osascript',
    ['-l', 'JavaScript', '-e', MAC_SAVE_PANEL_JXA, '--', safeName, defaultDir, title],
    { timeout: 300000 },
  );

  const parsed = JSON.parse(String(stdout || '{}').trim() || '{}');
  if (!parsed.ok || !parsed.path) {
    return { ok: false, canceled: true };
  }

  fs.mkdirSync(path.dirname(parsed.path), { recursive: true });
  fs.copyFileSync(absPath, parsed.path);
  return {
    ok: true,
    canceled: false,
    savedPath: parsed.path,
    filename: path.basename(parsed.path),
    folder: path.basename(path.dirname(parsed.path)),
  };
}

export function revealPathInFileManager(absPath) {
  if (!absPath || !fs.existsSync(absPath)) return false;
  if (process.platform === 'darwin') {
    execFile('/usr/bin/open', ['-R', absPath], () => {});
    return true;
  }
  return false;
}
