/** Validate required settings before the local Windows launcher opens a database connection. */
export function windowsConfigurationError(env: NodeJS.ProcessEnv): string | null {
  if (!env.DATABASE_URL) return 'V config.env nastavi DATABASE_URL za PostgreSQL.';
  try {
    const url = new URL(env.DATABASE_URL);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.pathname || url.pathname === '/') throw new Error();
  } catch {
    return 'DATABASE_URL mora biti veljaven URL PostgreSQL z imenom zbirke.';
  }
  if (!env.DATA_KEY || Buffer.from(env.DATA_KEY, 'base64').length < 32) {
    return 'V config.env nastavi in varno shrani DATA_KEY (vsaj 32 naključnih bajtov, kodiranih base64).';
  }
  return null;
}
