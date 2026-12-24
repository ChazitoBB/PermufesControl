import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const versionInfo = JSON.parse(readFileSync(join(raiz, 'version.json'), 'utf8'));
const version = String(versionInfo.version || '').trim();
const versionCode = Number(versionInfo.versionCode);

if (!/^\d+\.\d+\.\d+$/.test(version)) {
  throw new Error('version.json debe usar el formato mayor.menor.parche, por ejemplo 1.1.0.');
}
if (!Number.isInteger(versionCode) || versionCode <= 0) {
  throw new Error('version.json necesita un versionCode entero mayor que cero.');
}

const packagePath = join(raiz, 'package.json');
const packageJson = JSON.parse(readFileSync(packagePath, 'utf8'));
packageJson.version = version;
writeFileSync(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);

const lockPath = join(raiz, 'package-lock.json');
const lockJson = JSON.parse(readFileSync(lockPath, 'utf8'));
lockJson.version = version;
if (lockJson.packages?.['']) {
  lockJson.packages[''].version = version;
}
writeFileSync(lockPath, `${JSON.stringify(lockJson, null, 2)}\n`);

const gradlePath = join(raiz, 'android', 'app', 'build.gradle');
const gradle = readFileSync(gradlePath, 'utf8')
  .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"[^"]+"/, `versionName "${version}"`);
if (!gradle.includes(`versionCode ${versionCode}`) || !gradle.includes(`versionName "${version}"`)) {
  throw new Error('No se pudo actualizar versionCode o versionName en android/app/build.gradle.');
}
writeFileSync(gradlePath, gradle);

writeFileSync(
  join(raiz, 'src', 'app', 'version.ts'),
  `/** Generado por scripts/sync-version.mjs desde version.json. No editar a mano. */\n` +
    `export const APP_VERSION = '${version}';\n` +
    `export const APP_VERSION_CODE = ${versionCode};\n`
);

console.log(`Versión sincronizada: ${version} (${versionCode})`);
