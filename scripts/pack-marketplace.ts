/**
 * Packs the marketplace's release (extensions/003 FR-603, T-244): one gzipped archive per item version of every
 * library under `libraries/`, made by `git archive` from git's objects so each file keeps the mode git holds
 * (decision 217), and `index.json`, `marketplace-index/1.0.0`. The new index lists every version the last verified
 * index listed, at the tagged URL of the release that published it, with that release's serial, and each version new
 * in this release at this release's tag; a version listed again with another content hash is refused (a version is
 * immutable). Each item's content hash is its library's hashes sidecar's, written by `library index` and checked by
 * `library-check`. `withdrawn.json` and `revoked.json` at the repository's root, when present, give the index's
 * `withdrawn` ids and the `revoked` publisher identities (T-238).
 *
 * `node scripts/pack-marketplace.ts --serial <n> --tag <tag> --repository <owner/name> --out <folder>`, after
 * `next-serial.ts`, with the releases downloaded under `releases/`.
 *
 * @epic extensions
 * @feature 003-libraries-and-presets
 * @user-story US-008: Install presets from libraries
 * @requirement FR-603
 * @task T-244
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { gzipSync } from 'node:zlib';
import { cosignVerified, latestVerified, releasesIn } from './next-serial.ts';

/** One version as the index lists it. */
interface IndexVersion {
  readonly version: string;
  readonly contentHash: string;
  readonly archive: string;
  readonly maestro: string;
  readonly serial: number;
}

/** One item of the index. */
interface IndexItem {
  readonly library: string;
  readonly kind: string;
  readonly type?: string;
  readonly name: string;
  readonly description?: string;
  versions: IndexVersion[];
}

const keyOf = (item: { kind: string; type?: string | undefined; name: string }): string =>
  item.kind === 'configuration' ? `configuration/${item.type ?? ''}/${item.name}` : `${item.kind}/${item.name}`;

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;

/**
 * The items of the last verified index, by library and key. Releases that exist and do not verify stop the pack
 * (`latestVerified` throws), and a serial not above the last verified one too: the new index carries every version.
 */
async function carried(serial: number): Promise<Map<string, IndexItem>> {
  const items = new Map<string, IndexItem>();
  if (!existsSync('releases')) return items;
  const latest = await latestVerified(releasesIn('releases'), cosignVerified('releases'));
  if (latest === undefined) return items;
  const index = JSON.parse(new TextDecoder().decode(latest.index)) as { serial: number; items: IndexItem[] };
  if (!(serial > index.serial)) throw new Error(`--serial ${String(serial)} is not above ${String(index.serial)}`);
  for (const item of index.items)
    items.set(`${item.library}:${keyOf(item)}`, { ...item, versions: [...item.versions] });
  return items;
}

/** Packs one item folder at HEAD, its modes git's. */
function archiveOf(path: string): Uint8Array {
  return gzipSync(execFileSync('git', ['archive', '--format=tar', `HEAD:${path}`], { maxBuffer: 64 * 1024 * 1024 }));
}

/** The manifest's `maestro` range, or any. */
function maestroOf(folder: string): string {
  for (const file of readdirSync(folder)) {
    if (!file.endsWith('.json')) continue;
    const manifest = readJson<{ maestro?: unknown }>(join(folder, file));
    if (typeof manifest.maestro === 'string' && manifest.maestro !== '') return manifest.maestro;
  }
  return '*';
}

const { values } = parseArgs({
  options: {
    serial: { type: 'string' },
    tag: { type: 'string' },
    repository: { type: 'string' },
    out: { type: 'string' },
  },
});
const serial = Number(values.serial);
const { tag = '', repository = '', out = 'out' } = values;
if (
  !Number.isSafeInteger(serial) ||
  serial < 1 ||
  !/^[A-Za-z0-9._-]+$/.test(tag) ||
  !/^[\w.-]+\/[\w.-]+$/.test(repository)
) {
  process.stderr.write('::error::--serial, --tag and --repository are required\n');
  process.exit(1);
}
mkdirSync(join(out, 'archives'), { recursive: true });
const items = await carried(serial);
const before = new Map([...items].map(([id, item]) => [id, item.versions.length]));
// An item is installed as `marketplace:<kind>/<name>`, so one name is held by one library only (T-160).
const owners = new Map([...items.values()].map((item) => [keyOf(item), item.library]));
for (const library of readdirSync('libraries')) {
  const root = join('libraries', library);
  const manifest = readJson<{
    index: { kind: string; type?: string; name: string; path: string; version: string; description: string }[];
  }>(join(root, 'maestro-library.json'));
  const hashes = readJson<{ items: Record<string, { version: string; contentHash: string }> }>(
    join(root, 'maestro-library.hashes.json'),
  );
  for (const entry of manifest.index) {
    const key = keyOf({ ...entry, type: entry.kind === 'configuration' ? entry.type : undefined });
    const hashed = hashes.items[key];
    if (hashed === undefined || hashed.version !== entry.version)
      throw new Error(`${library}:${key} has no current hash`);
    const id = `${library}:${key}`;
    const owner = owners.get(key);
    if (owner !== undefined && owner !== library)
      throw new Error(`${key} is already published by ${owner}: rename it in ${library}`);
    owners.set(key, library);
    const item: IndexItem = items.get(id) ?? {
      library,
      kind: entry.kind,
      ...(entry.kind === 'configuration' && entry.type !== undefined ? { type: entry.type } : {}),
      name: entry.name,
      description: entry.description,
      versions: [],
    };
    const listed = item.versions.find((one) => one.version === entry.version);
    if (listed !== undefined && listed.contentHash !== hashed.contentHash) {
      throw new Error(`${id}@${entry.version} was published with another content hash: give it a new version`);
    }
    if (listed === undefined) {
      const file = `${library}-${key.replaceAll('/', '-')}-${entry.version}.tgz`;
      writeFileSync(join(out, 'archives', file), archiveOf(join(root, entry.path)));
      item.versions.push({
        version: entry.version,
        contentHash: hashed.contentHash,
        archive: `https://github.com/${repository}/releases/download/${tag}/${file}`,
        maestro: maestroOf(join(root, entry.path)),
        serial,
      });
    }
    items.set(id, item);
  }
}
// Every version the last index listed is listed again (a version is never dropped by a release).
for (const [id, count] of before) {
  if ((items.get(id)?.versions.length ?? 0) < count) throw new Error(`${id} lost a version it was published with`);
}
const optional = (file: string): unknown[] | undefined => (existsSync(file) ? readJson<unknown[]>(file) : undefined);
const withdrawn = optional('withdrawn.json');
const revoked = optional('revoked.json');
const index = {
  schema: '1.0.0',
  serial,
  publishedAt: new Date().toISOString(),
  items: [...items.values()],
  ...(withdrawn === undefined ? {} : { withdrawn }),
  ...(revoked === undefined ? {} : { revoked }),
};
writeFileSync(join(out, 'index.json'), `${JSON.stringify(index, null, 2)}\n`);
process.stdout.write(`index.json: serial ${String(serial)}, ${String(items.size)} items\n`);
