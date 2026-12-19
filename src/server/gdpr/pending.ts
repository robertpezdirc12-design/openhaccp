import { randomUUID } from 'node:crypto';
import { lstat, mkdir, open, readdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from '../config.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const pendingDir = () => join(config.filesDir, '.erasure-pending');
export type PendingErasure = { file: string; o: string; p: string };

/** Write and flush an intent before DB commit; an intent is NOT itself an instruction to erase. */
export async function markErasurePending(o: string, p: string): Promise<string> {
  if (!UUID.test(o) || !UUID.test(p)) throw new Error('Invalid erasure identifiers');
  const dir = pendingDir();
  await mkdir(dir, { recursive: true });
  const dirStat = await lstat(dir);
  if (!dirStat.isDirectory() || dirStat.isSymbolicLink()) throw new Error('Nevarna mapa oznak izbrisov.');
  const path = join(dir, randomUUID() + '.json');
  const file = await open(path, 'wx', 0o600);
  try {
    await file.writeFile(JSON.stringify({ o, p }) + '\n');
    await file.sync();
  } finally { await file.close(); }
  return path;
}

export async function clearErasurePending(path: string) { await rm(path); }

/** Unknown or damaged markers block startup; never infer that a transaction committed from an intent alone. */
export async function listPendingErasures(): Promise<PendingErasure[]> {
  const dir = pendingDir();
  let names;
  try {
    const stat = await lstat(dir);
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Nevarna mapa oznak izbrisov.');
    names = await readdir(dir, { withFileTypes: true });
  } catch (err) { if ((err as NodeJS.ErrnoException).code === 'ENOENT') return []; throw err; }
  if (names.length > 100_000) throw new Error('Preveč nerešenih oznak izbrisov. Zagon je ustavljen.');
  const out: PendingErasure[] = [];
  for (const entry of names) {
    if (!entry.isFile() || !/^[0-9a-f-]{36}\.json$/.test(entry.name)) throw new Error('Neveljavna oznaka izbrisa. Zagon je ustavljen; potreben je strokovni pregled.');
    const path = join(dir, entry.name);
    let item: { o?: unknown; p?: unknown };
    try {
      const file = await open(path, 'r');
      let data: Buffer;
      try {
        const stat = await file.stat();
        if (!stat.isFile() || stat.size > 1024) throw new Error('invalid size');
        const buffer = Buffer.alloc(1025);
        const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
        if (bytesRead !== stat.size || bytesRead > 1024) throw new Error('file changed or incomplete');
        data = buffer.subarray(0, bytesRead);
      } finally { await file.close(); }
      item = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(data)) as { o?: unknown; p?: unknown };
      if (!item || typeof item.o !== 'string' || !UUID.test(item.o) || typeof item.p !== 'string' || !UUID.test(item.p)) throw new Error('shape');
    } catch (cause) { throw new Error('Neberljiva oznaka izbrisa. Zagon je ustavljen; potreben je strokovni pregled.', { cause }); }
    out.push({ file: path, o: item.o as string, p: item.p as string });
  }
  return out;
}
