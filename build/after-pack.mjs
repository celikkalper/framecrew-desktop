import { chmodSync } from 'node:fs';
import path from 'node:path';

/** The terminal library starts tools on a Mac through a small program of its own, which arrives from npm without the right to run. */
export default ({ electronPlatformName, appOutDir, packager, arch }) => {
  if (electronPlatformName !== 'darwin') return;
  const name = { 1: 'x64', 3: 'arm64' }[arch];
  chmodSync(path.join(appOutDir, `${packager.appInfo.productFilename}.app`, 'Contents/Resources/app.asar.unpacked/node_modules/node-pty/prebuilds', `darwin-${name}`, 'spawn-helper'), 0o755);
};
