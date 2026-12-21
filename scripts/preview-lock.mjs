import { openSync, readFileSync, closeSync, writeFileSync, unlinkSync, statSync } from 'node:fs';

export function acquirePreviewLock(file) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const fd = openSync(file, 'wx');
      try { writeFileSync(fd, String(process.pid)); } finally { closeSync(fd); }
      return true;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      try {
        const pid = Number(readFileSync(file, 'utf8'));
        if (!pid && Date.now() - statSync(file).mtimeMs < 10000) return false;
        if (Number.isInteger(pid) && pid > 0) {
          try { process.kill(pid, 0); return false; }
          catch (probe) { if (probe.code !== 'ESRCH') return false; }
        }
        unlinkSync(file);
      } catch (readError) { if (readError.code !== 'ENOENT') throw readError; }
    }
  }
  return false;
}

export function releasePreviewLock(file) {
  try { if (readFileSync(file, 'utf8') === String(process.pid)) unlinkSync(file); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
