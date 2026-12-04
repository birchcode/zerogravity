import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { THUMB_DIR } from './config.mjs';

const execFileAsync = promisify(execFile);

const MAX_CONCURRENCY = 4;
let activeJobs = 0;
const waitQueue = [];

function runLimited(fn) {
  return new Promise((resolve, reject) => {
    const run = async () => {
      activeJobs += 1;
      try {
        resolve(await fn());
      } catch (err) {
        reject(err);
      } finally {
        activeJobs -= 1;
        const next = waitQueue.shift();
        if (next) next();
      }
    };
    if (activeJobs < MAX_CONCURRENCY) {
      run();
    } else {
      waitQueue.push(run);
    }
  });
}

function findBin(candidates) {
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return candidates[candidates.length - 1];
}

const FFMPEG = findBin([path.join(os.homedir(), '.local', 'bin', 'ffmpeg'), '/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg', 'ffmpeg']);
const FFPROBE = findBin([path.join(os.homedir(), '.local', 'bin', 'ffprobe'), '/opt/homebrew/bin/ffprobe', '/usr/local/bin/ffprobe', 'ffprobe']);
const SIPS = '/usr/bin/sips';

/**
 * Fast header-only dimension probe for PNG, JPEG, GIF, WEBP (zero subprocesses!).
 */
export function probeImageDimensionsSync(filePath) {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(65536);
    const bytesRead = fs.readSync(fd, buf, 0, buf.length, 0);
    if (bytesRead < 24) return null;

    // PNG: 89 50 4E 47 0D 0A 1A 0A, IHDR width/height at offset 16..24
    if (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    ) {
      return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
    }

    // GIF: GIF87a / GIF89a
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
      return { width: buf.readUInt16LE(6), height: buf.readUInt16LE(8) };
    }

    // WEBP: RIFF....WEBP
    if (
      buf.toString('ascii', 0, 4) === 'RIFF' &&
      buf.toString('ascii', 8, 12) === 'WEBP'
    ) {
      const chunk = buf.toString('ascii', 12, 16);
      if (chunk === 'VP8X' && bytesRead >= 30) {
        const w = 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16));
        const h = 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16));
        return { width: w, height: h };
      }
      if (chunk === 'VP8 ' && bytesRead >= 30) {
        const w = buf.readUInt16LE(26) & 0x3fff;
        const h = buf.readUInt16LE(28) & 0x3fff;
        return { width: w, height: h };
      }
      if (chunk === 'VP8L' && bytesRead >= 25) {
        const bits = buf.readUInt32LE(21);
        const w = (bits & 0x3fff) + 1;
        const h = ((bits >> 14) & 0x3fff) + 1;
        return { width: w, height: h };
      }
    }

    // JPEG: FF D8
    if (buf[0] === 0xff && buf[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < bytesRead) {
        if (buf[offset] !== 0xff) {
          offset += 1;
          continue;
        }
        const marker = buf[offset + 1];
        if (marker === 0xd8 || marker === 0xd9) {
          offset += 2;
          continue;
        }
        if (
          (marker >= 0xc0 && marker <= 0xc3) ||
          (marker >= 0xc5 && marker <= 0xc7) ||
          (marker >= 0xc9 && marker <= 0xcb) ||
          (marker >= 0xcd && marker <= 0xcf)
        ) {
          const height = buf.readUInt16BE(offset + 5);
          const width = buf.readUInt16BE(offset + 7);
          return { width, height };
        }
        const len = buf.readUInt16BE(offset + 2);
        if (len < 2) break;
        offset += 2 + len;
      }
    }
  } catch {
    return null;
  } finally {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore
      }
    }
  }
  return null;
}

export class ThumbnailService {
  constructor(thumbDir = THUMB_DIR) {
    this.thumbDir = thumbDir;
    fs.mkdirSync(this.thumbDir, { recursive: true });
    this.inFlight = new Map();
  }

  async probeAV(filePath) {
    return runLimited(async () => {
      try {
        const { stdout } = await execFileAsync(
          FFPROBE,
          [
            '-v',
            'error',
            '-show_entries',
            'format=duration:stream=width,height,codec_type',
            '-of',
            'json',
            filePath,
          ],
          { timeout: 10000 },
        );
        const parsed = JSON.parse(stdout);
        const duration = Number(parsed?.format?.duration || 0);
        const videoStream = (parsed?.streams || []).find((s) => s.codec_type === 'video');
        return {
          width: Number(videoStream?.width || 0),
          height: Number(videoStream?.height || 0),
          durationSec: Number.isFinite(duration) ? duration : 0,
        };
      } catch {
        return { width: 0, height: 0, durationSec: 0 };
      }
    });
  }

  /**
   * Returns a cached JPEG thumbnail path for images & videos.
   * For SVG and GIF, returns null (serve original directly).
   */
  async getThumbnail(item) {
    if (item.ext === '.svg' || item.ext === '.gif') return null;
    if (item.mediaType === 'audio') return null;

    const outPath = path.join(this.thumbDir, `${item.id}_${item.mtimeMs}.jpg`);
    if (fs.existsSync(outPath)) return outPath;

    const key = `thumb:${outPath}`;
    if (this.inFlight.has(key)) return this.inFlight.get(key);

    const promise = runLimited(async () => {
      if (fs.existsSync(outPath)) return outPath;
      const tmpPath = `${outPath}.tmp.${process.pid}.jpg`;
      try {
        if (item.mediaType === 'video') {
          await execFileAsync(
            FFMPEG,
            [
              '-y',
              '-ss',
              '0.5',
              '-i',
              item.absPath,
              '-frames:v',
              '1',
              '-vf',
              "scale='min(960,iw)':-2",
              '-q:v',
              '4',
              tmpPath,
            ],
            { timeout: 15000 },
          ).catch(async () => {
            await execFileAsync(
              FFMPEG,
              [
                '-y',
                '-i',
                item.absPath,
                '-frames:v',
                '1',
                '-vf',
                "scale='min(960,iw)':-2",
                '-q:v',
                '4',
                tmpPath,
              ],
              { timeout: 15000 },
            );
          });
        } else if (
          fs.existsSync(SIPS) &&
          (item.ext === '.png' || item.ext === '.jpg' || item.ext === '.jpeg')
        ) {
          await execFileAsync(
            SIPS,
            ['-Z', '960', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', item.absPath, '--out', tmpPath],
            { timeout: 10000 },
          );
        } else {
          await execFileAsync(
            FFMPEG,
            [
              '-y',
              '-i',
              item.absPath,
              '-frames:v',
              '1',
              '-vf',
              "scale='min(960,iw)':-2",
              '-q:v',
              '4',
              tmpPath,
            ],
            { timeout: 12000 },
          );
        }

        if (fs.existsSync(tmpPath)) {
          fs.renameSync(tmpPath, outPath);
          return outPath;
        }
        return null;
      } catch {
        try {
          if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
        } catch {
          // ignore
        }
        return null;
      }
    }).finally(() => {
      this.inFlight.delete(key);
    });

    this.inFlight.set(key, promise);
    return promise;
  }

  /**
   * Generates a 56-bar normalized waveform peaks array + duration for audio files.
   */
  async getWaveform(item) {
    const outPath = path.join(this.thumbDir, `${item.id}_${item.mtimeMs}.peaks.json`);
    if (fs.existsSync(outPath)) {
      try {
        return JSON.parse(fs.readFileSync(outPath, 'utf8'));
      } catch {
        // regenerate
      }
    }

    const key = `wave:${outPath}`;
    if (this.inFlight.has(key)) return this.inFlight.get(key);

    const promise = runLimited(async () => {
      const bars = 56;
      try {
        const probe = await this.probeAV(item.absPath);
        const { stdout } = await execFileAsync(
          FFMPEG,
          [
            '-v',
            'error',
            '-i',
            item.absPath,
            '-ac',
            '1',
            '-ar',
            '4000',
            '-f',
            's16le',
            'pipe:1',
          ],
          { encoding: 'buffer', maxBuffer: 32 * 1024 * 1024, timeout: 15000 },
        );

        const sampleCount = Math.floor(stdout.length / 2);
        const peaks = new Array(bars).fill(0.08);
        if (sampleCount > 0) {
          const step = Math.max(1, Math.floor(sampleCount / bars));
          let maxVal = 1;
          const raw = new Array(bars).fill(0);
          for (let b = 0; b < bars; b += 1) {
            const start = b * step;
            const end = Math.min(sampleCount, start + step);
            let peak = 0;
            for (let i = start; i < end; i += 2) {
              const s = Math.abs(stdout.readInt16LE(i * 2));
              if (s > peak) peak = s;
            }
            raw[b] = peak;
            if (peak > maxVal) maxVal = peak;
          }
          for (let b = 0; b < bars; b += 1) {
            peaks[b] = Number(Math.max(0.08, Math.min(1, raw[b] / maxVal)).toFixed(3));
          }
        }

        const result = { durationSec: probe.durationSec, peaks };
        fs.writeFileSync(outPath, JSON.stringify(result));
        return result;
      } catch {
        return {
          durationSec: item.durationSec || 0,
          peaks: Array.from({ length: bars }, (_, i) =>
            Number((0.2 + 0.55 * Math.abs(Math.sin(i * 0.45))).toFixed(3)),
          ),
        };
      }
    }).finally(() => {
      this.inFlight.delete(key);
    });

    this.inFlight.set(key, promise);
    return promise;
  }
}
