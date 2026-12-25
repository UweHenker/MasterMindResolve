/**
 * Baut die Windows-App und das .msi nach dist-windows/. Benötigt Windows mit
 * dem .NET SDK ab Version 8; WebView2-Bibliothek und WiX lädt NuGet.
 * Der Web-Build in dist/ muss vorliegen, siehe `npm run build:windows`.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = join(root, 'dist-windows');
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string };
const msi = join(out, `Farbcode-Loeser-${version}-x64.msi`);

const dotnet = (...args: string[]): void => {
  execFileSync('dotnet', [...args, '--configuration', 'Release', '--nologo'], { cwd: join(root, 'windows'), stdio: 'inherit' });
};

rmSync(out, { recursive: true, force: true });
dotnet('build', 'App.csproj', `-p:Version=${version}`, '--output', join(out, 'app'));
dotnet(
  'build',
  'Installer.wixproj',
  `-p:AppVersion=${version}`,
  `-p:AppFiles=${join(out, 'app')}`,
  `-p:WebFiles=${join(root, 'dist')}`,
  '--output',
  join(out, 'msi'),
);
copyFileSync(join(out, 'msi', 'Installer.msi'), msi);
console.log(`Fertig: ${msi}`);
