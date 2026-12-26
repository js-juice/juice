import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { lstat, mkdtemp, readFile, readdir, readlink, rename, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repository = 'https://github.com/js-juice/juice-docs.git';
const root = fileURLToPath(new URL('../', import.meta.url));
const target = join(root, 'docs');
const marker = '.juice-docs-install.json';

async function exists(path) {
  try { return await lstat(path); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

// Fingerprint installed files so refreshing never silently overwrites local changes.
async function fingerprint(directory) {
  const hash = createHash('sha256');
  async function walk(path, relative = '') {
    for (const name of (await readdir(path)).sort()) {
      if (!relative && name === marker) continue;
      const absolute = join(path, name);
      const key = relative ? `${relative}/${name}` : name;
      const info = await lstat(absolute);
      if (info.isDirectory()) { hash.update(JSON.stringify(['dir', key])); await walk(absolute, key); }
      else if (info.isSymbolicLink()) hash.update(JSON.stringify(['link', key, await readlink(absolute)]));
      else if (info.isFile()) hash.update(JSON.stringify(['file', key, createHash('sha256').update(await readFile(absolute)).digest('hex')]));
      else throw new Error(`Unexpected file type in documentation: ${key}`);
    }
  }
  await walk(directory);
  return hash.digest('hex');
}

async function validateExisting() {
  const info = await exists(target);
  if (!info) return false;
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('docs/ is not a managed documentation directory. Move it aside before loading.');
  let installed;
  try { installed = JSON.parse(await readFile(join(target, marker), 'utf8')); }
  catch { throw new Error('docs/ already exists but is not managed by this command. Move it aside before loading.'); }
  if (installed.repository !== repository || installed.fingerprint !== await fingerprint(target)) {
    throw new Error('docs/ contains local edits. Preserve them before refreshing from juice-docs.');
  }
  return true;
}

async function load() {
  await validateExisting();
  const staging = await mkdtemp(join(root, '.juice-docs-load-'));
  const checkout = join(staging, 'checkout');
  const backup = join(staging, 'previous');
  let swapCompleted = false;
  try {
    execFileSync('git', ['clone', '--depth', '1', '--single-branch', '--no-recurse-submodules', repository, checkout], { stdio: 'inherit', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    const commit = execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    for (const file of ['index.html', 'docs/assets/js/docs.js', 'juice.config.mjs']) {
      if (!(await exists(join(checkout, file)))?.isFile()) throw new Error(`juice-docs is missing ${file}`);
    }
    await rm(join(checkout, '.git'), { recursive: true, force: true });
    await rm(join(checkout, '.gitmodules'), { force: true });
    // The docs upstream uses vendor/juice for standalone previews. Here Juice is the parent.
    await rm(join(checkout, 'vendor', 'juice'), { recursive: true, force: true });
    const upstreamConfig = join(checkout, 'juice.config.upstream.mjs');
    if (await exists(upstreamConfig)) throw new Error('juice-docs already contains juice.config.upstream.mjs; cannot safely generate local configuration.');
    await rename(join(checkout, 'juice.config.mjs'), upstreamConfig);
    await writeFile(join(checkout, 'juice.config.mjs'), 'import config from "./juice.config.upstream.mjs";\nexport default { ...config, juiceRoot: "../" };\n');
    const metadata = { repository, commit, fingerprint: await fingerprint(checkout) };
    await writeFile(join(checkout, marker), JSON.stringify(metadata, null, 2) + '\n');
    const hadPrevious = await validateExisting();
    if (hadPrevious) await rename(target, backup);
    try { await rename(checkout, target); swapCompleted = true; }
    catch (error) { if (hadPrevious) await rename(backup, target); throw error; }
    console.log(`Loaded Juice Docs at ${commit} into docs/. Serve the Juice root and open /docs/index.html.`);
  } finally {
    // If restoration itself failed, preserve the backup rather than delete user files.
    if (await exists(backup) && !swapCompleted) console.error(`Previous documentation is preserved at ${backup}`);
    else await rm(staging, { recursive: true, force: true });
  }
}

try { await load(); }
catch (error) { console.error(error.message); process.exitCode = 1; }
