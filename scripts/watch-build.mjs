import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { join } from 'node:path';
import { writeFile } from 'node:fs/promises';
const run = promisify(execFile);
const eas = process.platform === 'win32' ? join(process.env.APPDATA, 'npm/node_modules/eas-cli/bin/run') : process.env.EAS_CLI_PATH;
if (!eas || !process.argv[2]) throw new Error('Provide a build ID and installed EAS CLI.');
let previous = '';
for (;;) {
  const { stdout } = await run(process.execPath, [eas, 'build:view', process.argv[2], '--json'], { timeout: 60000, maxBuffer: 1024 * 1024 });
  const build = JSON.parse(stdout);
  const result = { id: build.id, status: build.status, version: build.appVersion, versionCode: build.appBuildVersion, url: `https://expo.dev/accounts/marshals-hanger/projects/lockin/builds/${build.id}`, apk: build.artifacts?.buildUrl || null };
  await writeFile('artifacts/phase-7/build.json', JSON.stringify(result, null, 2) + '\n');
  if (result.status !== previous) { console.log(JSON.stringify(result)); previous = result.status; }
  if (['FINISHED', 'ERRORED', 'CANCELED'].includes(result.status)) break;
  await new Promise((resolve) => setTimeout(resolve, 45000));
}
