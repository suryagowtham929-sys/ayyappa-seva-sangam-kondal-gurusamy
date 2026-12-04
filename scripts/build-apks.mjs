import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const clientDir = path.join(rootDir, 'client');
const androidDir = path.join(clientDir, 'android');
const releasesDir = path.join(rootDir, 'releases');

const argTarget = (process.argv[2] || 'all').toLowerCase();
const targets =
  argTarget === 'admin' ? ['admin'] : argTarget === 'user' ? ['user'] : ['admin', 'user'];

function resolveEnv() {
  const env = { ...process.env };
  const studioJbr = 'C:\\Program Files\\Android\\Android Studio\\jbr';
  if (fs.existsSync(studioJbr)) {
    env.JAVA_HOME = studioJbr;
    env.PATH = `${path.join(studioJbr, 'bin')};${env.PATH || ''}`;
  }

  if (!env.ANDROID_HOME && !env.ANDROID_SDK_ROOT && env.LOCALAPPDATA) {
    const defaultSdk = path.join(env.LOCALAPPDATA, 'Android', 'Sdk');
    if (fs.existsSync(defaultSdk)) {
      env.ANDROID_HOME = defaultSdk;
      env.ANDROID_SDK_ROOT = defaultSdk;
    }
  }
  return env;
}

function runStep(cmd, args, cwd, env) {
  const result = spawnSync(cmd, args, {
    cwd,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
}

const env = resolveEnv();
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const gradleCmd = process.platform === 'win32' ? 'gradlew.bat' : './gradlew';

fs.mkdirSync(releasesDir, { recursive: true });

for (const role of targets) {
  const gradleTask = role === 'admin' ? 'assembleAdminDebug' : 'assembleUserDebug';
  const builtApk = path.join(
    androidDir,
    'app',
    'build',
    'outputs',
    'apk',
    role,
    'debug',
    `app-${role}-debug.apk`
  );
  const outputApk = path.join(releasesDir, `ayyappa-seva-${role}.apk`);

  console.log(`\n=== Building ${role.toUpperCase()} APK ===`);
  runStep(npmCmd, ['run', `build:${role}`], clientDir, env);
  runStep(npxCmd, ['cap', 'sync', 'android'], clientDir, env);
  runStep(gradleCmd, [gradleTask], androidDir, env);

  if (!fs.existsSync(builtApk)) {
    console.error(`Expected APK not found at: ${builtApk}`);
    process.exit(1);
  }
  fs.copyFileSync(builtApk, outputApk);
  console.log(`Created: ${outputApk}`);
}
