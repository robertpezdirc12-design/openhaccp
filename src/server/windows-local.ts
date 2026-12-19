import { spawn, execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify } from 'node:util';
import pg from 'pg';

const run = promisify(execFile);
const data = process.env.OPENHACCP_DATA_DIR;
if (!data || process.platform !== 'win32') throw new Error('Lokalni zaganjalnik je namenjen sistemu Windows.');
const root = resolve(data);
const database = join(root, 'postgres');
const secretsPath = join(root, 'secrets.json');
const bin = resolve('node_modules/@embedded-postgres/windows-x64/native/bin');
const pgctl = join(bin, 'pg_ctl.exe');
const initdb = join(bin, 'initdb.exe');
const port = 55441;
type Secrets = { databasePassword: string; dataKey: string };
const exists = async (path: string) => stat(path).then(() => true, (error: NodeJS.ErrnoException) => {
  if (error.code === 'ENOENT') return false;
  throw error;
});

await mkdir(root, { recursive: true });
let secrets: Secrets;
if (await exists(secretsPath)) {
  secrets = JSON.parse(await readFile(secretsPath, 'utf8')) as Secrets;
  if (!/^[a-f0-9]{64}$/.test(secrets.databasePassword) || Buffer.from(secrets.dataKey, 'base64').length !== 32) {
    throw new Error('Datoteka secrets.json je poškodovana. Obnovi jo iz varnostne kopije.');
  }
} else {
  if (await exists(database)) throw new Error('Manjka secrets.json. Za obstoječe podatke obnovi izvirno datoteko iz varnostne kopije.');
  secrets = { databasePassword: randomBytes(32).toString('hex'), dataKey: randomBytes(32).toString('base64') };
  await writeFile(secretsPath, JSON.stringify(secrets), { flag: 'wx', mode: 0o600 });
}

if (!(await exists(join(database, 'PG_VERSION')))) {
  if (await exists(database)) throw new Error('Priprava zbirke je bila prekinjena. Ne briši podatkov; preveri mapo postgres in varnostno kopijo.');
  const passwordFile = join(root, 'initdb-password.tmp');
  await writeFile(passwordFile, secrets.databasePassword, { mode: 0o600 });
  try {
    console.log('Pripravljam lokalno podatkovno zbirko; to lahko traja nekaj minut.');
    await run(initdb, ['-D', database, '-U', 'openhaccp', '--encoding=UTF8', '--auth=scram-sha-256', `--pwfile=${passwordFile}`], { windowsHide: true });
  } finally {
    await rm(passwordFile, { force: true });
  }
}
const version = (await readFile(join(database, 'PG_VERSION'), 'utf8')).trim();
if (version !== '18') throw new Error(`Različica zbirke PostgreSQL je ${version}, ta izdaja pa podpira 18. Podatkov ne briši.`);
const args = ['-D', database];
const running = await run(pgctl, [...args, 'status'], { windowsHide: true }).then(() => true, () => false);
if (!running) {
  console.log('Zaganjam lokalni PostgreSQL.');
  await run(pgctl, [...args, '-l', join(root, 'postgres.log'), '-o', `-h 127.0.0.1 -p ${port}`, '-w', 'start'], { windowsHide: true, timeout: 120_000 });
}
const connectionString = `postgres://openhaccp:${secrets.databasePassword}@127.0.0.1:${port}/postgres`;
let child: ReturnType<typeof spawn> | undefined;
try {
  // Never connect to a different server that happens to be listening on the configured port.
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const result = await client.query<{ data_directory: string }>('SHOW data_directory');
    if (resolve(result.rows[0]!.data_directory).toLowerCase() !== database.toLowerCase()) throw new Error('Na vratih je druga podatkovna zbirka.');
  } finally {
    await client.end();
  }
  const env = { ...process.env, NODE_ENV: 'production', HOST: '127.0.0.1', PORT: '3400', PUBLIC_URL: 'http://localhost:3400',
    DATABASE_URL: connectionString, DATA_KEY: secrets.dataKey, FILES_DIR: join(root, 'files'), COOKIE_SECURE: 'false', DEMO_MODE: 'false', MULTI_TENANT: 'false' };
  console.log('Zaganjam OpenHACCP. Odpri http://localhost:3400/app/');
  child = spawn(process.execPath, ['src/server/index.ts'], { env, stdio: ['inherit', 'pipe', 'inherit'], windowsHide: true });
  let opened = false;
  let startupLog = '';
  child.stdout?.on('data', (chunk: Buffer) => {
    process.stdout.write(chunk);
    if (!opened) {
      startupLog = (startupLog + chunk.toString()).slice(-4096);
      if (startupLog.includes('Server listening at')) {
        opened = true;
        if (process.env.OPENHACCP_NO_BROWSER !== '1') {
          const browser = spawn('rundll32.exe', ['url.dll,FileProtocolHandler', 'http://localhost:3400/app/'], { detached: true, stdio: 'ignore', windowsHide: true });
          browser.on('error', () => console.error('Brskalnika ni bilo mogoče odpreti; odpri http://localhost:3400/app/ ročno.'));
          browser.unref();
        }
      }
    }
  });
  let stopping = false;
  const stop = () => { stopping = true; child?.kill(); };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  const code = await new Promise<number>((done, reject) => {
    child!.once('error', reject);
    child!.once('exit', (status) => done(status ?? 1));
  });
  process.exitCode = stopping ? 0 : code;
} finally {
  console.log('Ustavljam lokalno podatkovno zbirko.');
  await run(pgctl, [...args, '-m', 'fast', '-w', 'stop'], { windowsHide: true, timeout: 60_000 });
}
