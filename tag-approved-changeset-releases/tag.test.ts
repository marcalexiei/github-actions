import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, beforeEach, test } from 'node:test';

interface GhCall {
  args: string;
  notes: string;
}

const script = path.join(import.meta.dirname, 'tag.sh');
const root = mkdtempSync(path.join(tmpdir(), 'tag-approved-changeset-releases-'));
const bin = path.join(root, 'bin');
const ghLog = path.join(root, 'gh.jsonl');
const outputFile = path.join(root, 'output');

/** Versions on npm, each with the commit its provenance names, or `null` for none. */
let registry = new Map<string, string | null>();

const server = createServer((request, response) => {
  const url = decodeURIComponent(request.url ?? '');
  const attestation = /^\/-\/npm\/v1\/attestations\/(?<spec>.+)$/.exec(url);
  const spec = attestation?.groups?.['spec'] ?? url.slice(1).replace(/\/(?=[^/]+$)/, '@');
  const published = registry.get(spec);
  if (published === undefined || (attestation && published === null)) {
    response.writeHead(404).end('{}');
    return;
  }
  if (!attestation) {
    response.writeHead(200).end('{}');
    return;
  }
  const predicate = {
    buildDefinition: { resolvedDependencies: [{ digest: { gitCommit: published } }] },
  };
  const payload = Buffer.from(JSON.stringify({ predicate })).toString('base64');
  const body = {
    attestations: [
      {
        predicateType: 'https://github.com/npm/attestation/tree/main/specs/publish/v0.1',
        bundle: {},
      },
      { predicateType: 'https://slsa.dev/provenance/v1', bundle: { dsseEnvelope: { payload } } },
    ],
  };
  response.writeHead(200).end(JSON.stringify(body));
});

let registryUrl = '';

before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  registryUrl = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;

  mkdirSync(bin);
  writeFileSync(
    path.join(bin, 'gh'),
    `#!/usr/bin/env bash
args="$*"
notes=""
while [ $# -gt 0 ]; do
  if [ "$1" = --notes-file ]; then notes="$(cat "$2")"; fi
  shift
done
jq -cn --arg args "$args" --arg notes "$notes" '{ args: $args, notes: $notes }' >> "${ghLog}"
`,
  );
  chmodSync(path.join(bin, 'gh'), 0o755);
});

after(() => {
  server.close();
  rmSync(root, { recursive: true, force: true });
});

let repo = '';

function git(...args: Array<string>): string {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8' }).trim();
}

function write(file: string, content: unknown): void {
  const target = path.join(repo, file);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, typeof content === 'string' ? content : JSON.stringify(content));
}

function commit(message: string): string {
  git('add', '--all');
  git('commit', '--quiet', '--message', message);
  return git('rev-parse', 'HEAD');
}

const changelog = `# @scope/a

## 1.1.0

### Minor Changes

- Something new.

## 1.0.0

- First.
`;

/** The release commit of `@scope/a@1.1.0`, and the one merged after it. */
let release = '';
let later = '';

beforeEach(() => {
  registry = new Map();
  rmSync(ghLog, { force: true });
  writeFileSync(outputFile, '');
  repo = mkdtempSync(path.join(root, 'repo-'));
  git('init', '--quiet', '--initial-branch=main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  write('package.json', { name: 'root', private: true });
  write('packages/a/package.json', { name: '@scope/a', version: '1.1.0' });
  write('packages/a/CHANGELOG.md', changelog);
  write('packages/private/package.json', { name: 'private', version: '1.0.0', private: true });
  write('site/package.json', { name: 'site', private: true });
  release = commit('chore: release');
  write('README.md', 'after the release');
  later = commit('docs: merged after the release');
});

async function run(env: Record<string, string> = {}): Promise<{
  code: number | null;
  stdout: string;
  calls: Array<GhCall>;
  output: string;
}> {
  const child = spawn('bash', [script], {
    cwd: repo,
    env: {
      ...process.env,
      PATH: `${bin}:${process.env['PATH'] ?? ''}`,
      NPM_REGISTRY: registryUrl,
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_OUTPUT: outputFile,
      ...env,
    },
  });
  let stdout = '';
  child.stdout.on('data', (chunk: Buffer) => {
    stdout += chunk.toString();
  });
  child.stderr.on('data', (chunk: Buffer) => {
    stdout += chunk.toString();
  });
  const [code] = (await once(child, 'close')) as [number | null];
  let calls: Array<GhCall> = [];
  try {
    calls = readFileSync(ghLog, 'utf8')
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as GhCall);
  } catch {
    // No release was created.
  }
  return { code, stdout, calls, output: readFileSync(outputFile, 'utf8') };
}

test('tags an approved version at its published commit, not at HEAD', async () => {
  registry.set('@scope/a@1.1.0', release);
  const { code, calls, output } = await run();
  assert.equal(code, 0);
  assert.notEqual(release, later);
  assert.deepEqual(calls, [
    {
      args: `release create @scope/a@1.1.0 --repo owner/repo --target ${release} --title @scope/a@1.1.0 --notes-file ${calls[0]?.args.split(' ').at(-1) ?? ''}`,
      notes: '### Minor Changes\n\n- Something new.',
    },
  ]);
  assert.equal(
    output,
    'published=true\npublished-packages=[{"name":"@scope/a","version":"1.1.0"}]\n',
  );
});

test('reads an entry from a changelog larger than a pipe buffer', async () => {
  const history = Array.from(
    { length: 5000 },
    (_, index) => `## 0.0.${String(index)}\n\n- An older change, long enough to fill the pipe.\n`,
  );
  write('packages/a/CHANGELOG.md', `${changelog}\n${history.join('\n')}`);
  const big = commit('chore: a long history');
  registry.set('@scope/a@1.1.0', big);
  const { code, calls } = await run();
  assert.equal(code, 0);
  assert.equal(calls[0]?.notes, '### Minor Changes\n\n- Something new.');
});

test('skips a tagged version and every private package', async () => {
  git('tag', '@scope/a@1.1.0', release);
  const { code, calls, output } = await run();
  assert.equal(code, 0);
  assert.deepEqual(calls, []);
  assert.equal(output, 'published=false\npublished-packages=[]\n');
});

test('tags nothing while a version is still staged', async () => {
  write('packages/b/package.json', { name: 'b', version: '2.0.0' });
  commit('feat: b');
  registry.set('@scope/a@1.1.0', release);
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /b@2\.0\.0 is not on npm yet/);
  assert.deepEqual(calls, []);
});

test('tags nothing when a version has no provenance', async () => {
  registry.set('@scope/a@1.1.0', null);
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /@scope\/a@1\.1\.0 has no provenance/);
  assert.deepEqual(calls, []);
});

test('tags nothing when the published commit is not on the branch', async () => {
  git('switch', '--quiet', '--create', 'other', `${release}~0`);
  write('elsewhere.md', 'not on main');
  const elsewhere = commit('chore: elsewhere');
  git('switch', '--quiet', 'main');
  registry.set('@scope/a@1.1.0', elsewhere);
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /was published from \w+, which is not on this branch/);
  assert.deepEqual(calls, []);
});

test('tags nothing when the changelog has no entry for the version', async () => {
  write('packages/a/package.json', { name: '@scope/a', version: '1.2.0' });
  const bumped = commit('chore: bump without a changelog entry');
  registry.set('@scope/a@1.2.0', bumped);
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /CHANGELOG\.md has no 1\.2\.0 entry/);
  assert.deepEqual(calls, []);
});

test('releases a version with a hyphen as a prerelease', async () => {
  write('packages/a/package.json', { name: '@scope/a', version: '2.0.0-next.0' });
  write('packages/a/CHANGELOG.md', `# @scope/a\n\n## 2.0.0-next.0\n\n- Next.\n\n${changelog}`);
  const next = commit('chore: prerelease');
  registry.set('@scope/a@2.0.0-next.0', next);
  const { code, calls } = await run();
  assert.equal(code, 0);
  assert.match(calls[0]?.args ?? '', / --prerelease /);
});

test('creates nothing on a dry run', async () => {
  registry.set('@scope/a@1.1.0', release);
  const { code, stdout, calls, output } = await run({ DRY_RUN: 'true' });
  assert.equal(code, 0);
  assert.match(stdout, new RegExp(`Would tag @scope/a@1\\.1\\.0 at ${release}`));
  assert.deepEqual(calls, []);
  assert.equal(output, 'published=false\npublished-packages=[]\n');
});

test('fails on a shallow clone', async () => {
  const shallow = path.join(root, `shallow-${path.basename(repo)}`);
  execFileSync('git', ['clone', '--quiet', '--depth=1', `file://${repo}`, shallow]);
  repo = shallow;
  const { code, stdout } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /fetch-depth: 0/);
});
