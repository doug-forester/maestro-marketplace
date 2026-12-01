/**
 * The marketplace index's next serial (extensions/003 FR-603, T-244, decision 219): the highest serial across every
 * release's index, each verified against the release workflow's own identity first, plus one. A release whose index
 * does not verify, or is not an index, is skipped; `latest` is never read, so re-pointing it at an older release changes
 * nothing, and no serial is kept in a file the workflow would push to. The first release's serial is 1. When releases
 * exist and none verifies (a release not downloaded whole, `identities.json` without the identity that signed them), the
 * run stops: a serial counted from nothing would be lower than the one Maestro already holds, and no version would be
 * carried forward (T-160).
 *
 * Run by `release.yml` in `maestro-marketplace` as `node scripts/next-serial.ts <releases folder>`, each release's
 * `index.json` and `index.sigstore.json` under `<folder>/<tag>/`, verified with `cosign verify-blob` against each
 * identity `identities.json` accepts (the old and the new during a change of signer, T-238), else `$SUBJECT` and
 * `$ISSUER`; it prints the serial.
 *
 * @epic extensions
 * @feature 003-libraries-and-presets
 * @user-story US-008: Install presets from libraries
 * @requirement FR-603
 * @task T-244
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** One release's index and its bundle, as downloaded. */
export interface ReleaseIndex {
  readonly tag: string;
  readonly index: Uint8Array;
  readonly bundle: Uint8Array;
}

/** Whether an index's bundle verifies against the workflow's identity. */
export type IndexVerifier = (index: Uint8Array, bundle: Uint8Array, tag: string) => Promise<boolean>;

/** An index's serial, or undefined when it is not an index with one. */
function serialOf(index: Uint8Array): number | undefined {
  try {
    const value = JSON.parse(new TextDecoder().decode(index)) as { serial?: unknown };
    return typeof value.serial === 'number' && Number.isSafeInteger(value.serial) && value.serial >= 0
      ? value.serial
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The next serial.
 * @param releases - every release's index and bundle.
 * @param verified - the identity check of one release's bundle.
 * @returns the highest verified serial plus one; 1 when there is no release.
 * @throws when releases exist and none verifies.
 */
export async function nextSerial(releases: readonly ReleaseIndex[], verified: IndexVerifier): Promise<number> {
  const latest = await latestVerified(releases, verified);
  if (latest === undefined) return 1;
  return (serialOf(latest.index) ?? 0) + 1;
}

/**
 * The release whose verified index has the highest serial: the one a new index carries every version forward from.
 * @param releases - every release's index and bundle.
 * @param verified - the identity check.
 * @returns that release; undefined when there is no release.
 * @throws when releases exist and none verifies.
 */
export async function latestVerified(
  releases: readonly ReleaseIndex[],
  verified: IndexVerifier,
): Promise<ReleaseIndex | undefined> {
  let latest: { release: ReleaseIndex; serial: number } | undefined;
  for (const release of releases) {
    const serial = serialOf(release.index);
    if (serial === undefined || (latest !== undefined && serial <= latest.serial)) continue;
    if (await verified(release.index, release.bundle, release.tag)) latest = { release, serial };
  }
  if (latest === undefined && releases.length > 0) {
    throw new Error(
      `none of the ${String(releases.length)} releases verifies against identities.json: a serial counted from nothing would go back`,
    );
  }
  return latest?.release;
}

/**
 * The releases a folder holds: `<folder>/<tag>/index.json` and `index.sigstore.json`.
 * @param folder - the releases' folder.
 * @returns each release.
 * @throws when a release lacks either file: every release is read whole, or the serial is not counted (T-160).
 */
export function releasesIn(folder: string): ReleaseIndex[] {
  return readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const index = join(folder, entry.name, 'index.json');
      const bundle = join(folder, entry.name, 'index.sigstore.json');
      if (!existsSync(index) || !existsSync(bundle))
        throw new Error(`release ${entry.name} was not downloaded whole (index.json and index.sigstore.json)`);
      return { tag: entry.name, index: readFileSync(index), bundle: readFileSync(bundle) };
    });
}

/** A signing identity: an OIDC issuer and a certificate subject, matched exactly. */
export interface SigningIdentity {
  readonly issuer: string;
  readonly subject: string;
}

/** Whether one bundle verifies one release's index against one identity. */
export type IdentityCheck = (tag: string, identity: SigningIdentity) => boolean;

/**
 * A verifier that accepts a release signed by any accepted identity (T-238): during a change of signer, the old and the
 * new, so releases the old identity signed still count for the serial and still carry their versions forward.
 * @param identities - the accepted identities, from `identities.json`.
 * @param check - the check of one release against one identity.
 * @returns the verifier.
 */
export function anyIdentity(identities: readonly SigningIdentity[], check: IdentityCheck): IndexVerifier {
  return (_index, _bundle, tag) => Promise.resolve(identities.some((identity) => check(tag, identity)));
}

/**
 * The identities the marketplace accepts: `identities.json` at the repository's root, or this workflow's own.
 * @returns the identities.
 */
export function acceptedIdentities(): SigningIdentity[] {
  if (existsSync('identities.json')) return JSON.parse(readFileSync('identities.json', 'utf8')) as SigningIdentity[];
  return [{ issuer: process.env.ISSUER ?? '', subject: process.env.SUBJECT ?? '' }];
}

/** `cosign verify-blob` of a release's index against one identity. */
function cosignCheck(folder: string): IdentityCheck {
  return (tag, identity) => {
    try {
      execFileSync(
        'cosign',
        [
          'verify-blob',
          '--bundle',
          join(folder, tag, 'index.sigstore.json'),
          '--certificate-identity',
          identity.subject,
          '--certificate-oidc-issuer',
          identity.issuer,
          join(folder, tag, 'index.json'),
        ],
        { stdio: 'ignore' },
      );
      return true;
    } catch {
      return false;
    }
  };
}

/**
 * The verifier of a folder's releases: each against every accepted identity, with cosign.
 * @param folder - the releases' folder.
 * @returns the verifier.
 */
export const cosignVerified = (folder: string): IndexVerifier => anyIdentity(acceptedIdentities(), cosignCheck(folder));

if (process.argv[1]?.endsWith('next-serial.ts') === true && process.argv[2] !== undefined) {
  const folder = process.argv[2];
  process.stdout.write(`${String(await nextSerial(releasesIn(folder), cosignVerified(folder)))}\n`);
}
