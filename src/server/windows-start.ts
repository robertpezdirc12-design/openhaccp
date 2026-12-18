import { windowsConfigurationError } from './windows-config.ts';

// Local Windows entry point: the launcher enforces loopback and production mode.
const error = windowsConfigurationError(process.env);
if (error) {
  console.error(error);
  process.exitCode = 1;
} else {
  await import('./index.ts');
}
