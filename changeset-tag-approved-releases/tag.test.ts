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

/** What the fake registry answers for one version. */
interface Published {
  /** The commit in the provenance, or `null` for no provenance. */
  commit: string | null;
  repository?: string;
  status?: number;
  attestationStatus?: number;
}

const script = path.join(import.meta.dirname, 'tag.sh');
const root = mkdtempSync(path.join(tmpdir(), 'changeset-tag-approved-releases-'));
const bin = path.join(root, 'bin');
const ghLog = path.join(root, 'gh.jsonl');
const outputFile = path.join(root, 'output');

let registry = new Map<string, Published>();

const server = createServer((request, response) => {
  const url = decodeURIComponent(request.url ?? '');
  const attestation = /^\/-\/npm\/v1\/attestations\/(?<spec>.+)$/.exec(url);
  const spec = attestation?.groups?.['spec'] ?? url.slice(1).replace(/\/(?=[^/]+$)/, '@');
  const published = registry.get(spec);
  if (published === undefined) {
    response.writeHead(404).end('{}');
    return;
  }
  if (!attestation) {
    response.writeHead(published.status ?? 200).end('{}');
    return;
  }
  if (published.attestationStatus !== undefined) {
    response.writeHead(published.attestationStatus).end('{}');
    return;
  }
  if (published.commit === null) {
    response.writeHead(404).end('{}');
    return;
  }
  const predicate = {
    buildDefinition: {
      externalParameters: {
        workflow: { repository: published.repository ?? 'https://github.com/owner/repo' },
      },
      resolvedDependencies: [{ digest: { gitCommit: published.commit } }],
    },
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
  // Fails for the tag in GH_FAIL.
  writeFileSync(
    path.join(bin, 'gh'),
    `#!/usr/bin/env bash
[ "$3" != "\${GH_FAIL:-}" ] || exit 1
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

/** The release commit of `@scope/a@1.1.0`, and a later commit. */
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
      GITHUB_SERVER_URL: 'https://github.com',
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

/** Adds package `b@2.0.0` and returns its commit. */
function releaseB(): string {
  write('packages/b/package.json', { name: 'b', version: '2.0.0' });
  write('packages/b/CHANGELOG.md', '# b\n\n## 2.0.0\n\n- B.\n');
  return commit('chore: release b');
}

test('tags the only public package v<version>, at its published commit and not at HEAD', async () => {
  registry.set('@scope/a@1.1.0', { commit: release });
  const { code, calls, output } = await run();
  assert.equal(code, 0);
  assert.notEqual(release, later);
  assert.equal(calls.length, 1);
  assert.match(
    calls[0]?.args ?? '',
    new RegExp(
      `^release create v1\\.1\\.0 --repo owner/repo --target ${release} --title v1\\.1\\.0 --notes-file `,
    ),
  );
  assert.equal(calls[0]?.notes, '### Minor Changes\n\n- Something new.');
  assert.equal(
    output,
    'published=true\npublished-packages=[{"name":"@scope/a","version":"1.1.0"}]\n',
  );
});

test('tags several packages <name>@<version>, each with its own notes', async () => {
  const released = releaseB();
  registry.set('@scope/a@1.1.0', { commit: release });
  registry.set('b@2.0.0', { commit: released });
  const { code, calls, output } = await run();
  assert.equal(code, 0);
  assert.deepEqual(
    calls.map((call) => [call.args.split(' ')[2], call.notes]),
    [
      ['@scope/a@1.1.0', '### Minor Changes\n\n- Something new.'],
      ['b@2.0.0', '- B.'],
    ],
  );
  assert.equal(
    output,
    'published=true\npublished-packages=[{"name":"@scope/a","version":"1.1.0"},{"name":"b","version":"2.0.0"}]\n',
  );
});

test('reads an entry from a changelog larger than a pipe buffer', async () => {
  const history = Array.from(
    { length: 5000 },
    (_, index) => `## 0.0.${String(index)}\n\n- An older change, long enough to fill the pipe.\n`,
  );
  write('packages/a/CHANGELOG.md', `${changelog}\n${history.join('\n')}`);
  const big = commit('chore: a long history');
  registry.set('@scope/a@1.1.0', { commit: big });
  const { code, calls } = await run();
  assert.equal(code, 0);
  assert.equal(calls[0]?.notes, '### Minor Changes\n\n- Something new.');
});

test('reads a changelog with CRLF line endings', async () => {
  write('packages/a/CHANGELOG.md', changelog.replaceAll('\n', '\r\n'));
  const crlf = commit('chore: CRLF');
  registry.set('@scope/a@1.1.0', { commit: crlf });
  const { code, calls } = await run();
  assert.equal(code, 0);
  assert.equal(calls[0]?.notes, '### Minor Changes\n\n- Something new.');
});

test('skips a tagged version and every private package', async () => {
  git('tag', 'v1.1.0', release);
  const { code, calls, output } = await run();
  assert.equal(code, 0);
  assert.deepEqual(calls, []);
  assert.equal(output, 'published=false\npublished-packages=[]\n');
});

test('skips the only public package when an older release tagged it <name>@<version>', async () => {
  git('tag', '@scope/a@1.1.0', release);
  const { code, calls } = await run();
  assert.equal(code, 0);
  assert.deepEqual(calls, []);
});

test('does not take v<version> for the tag of one of several packages', async () => {
  const released = releaseB();
  git('tag', '@scope/a@1.1.0', release);
  git('tag', 'v2.0.0', released);
  registry.set('b@2.0.0', { commit: released });
  const { code, calls } = await run();
  assert.equal(code, 0);
  assert.deepEqual(
    calls.map((call) => call.args.split(' ')[2]),
    ['b@2.0.0'],
  );
});

test('tags nothing while a version is still staged', async () => {
  releaseB();
  registry.set('@scope/a@1.1.0', { commit: release });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /b@2\.0\.0 is not on npm yet/);
  assert.deepEqual(calls, []);
});

test('tags nothing when a version has no provenance', async () => {
  registry.set('@scope/a@1.1.0', { commit: null });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /@scope\/a@1\.1\.0 has no provenance naming a commit/);
  assert.deepEqual(calls, []);
});

test('tags nothing when the provenance names something other than a commit', async () => {
  registry.set('@scope/a@1.1.0', { commit: 'main' });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /has no provenance naming a commit/);
  assert.deepEqual(calls, []);
});

test('tags nothing when the version was built in another repository', async () => {
  registry.set('@scope/a@1.1.0', { commit: release, repository: 'https://github.com/fork/repo' });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(
    stdout,
    /was built in 'https:\/\/github\.com\/fork\/repo', not https:\/\/github\.com\/owner\/repo/,
  );
  assert.deepEqual(calls, []);
});

test('tags nothing when the published commit is not on the branch', async () => {
  git('switch', '--quiet', '--create', 'other', release);
  write('elsewhere.md', 'not on main');
  const elsewhere = commit('chore: elsewhere');
  git('switch', '--quiet', 'main');
  registry.set('@scope/a@1.1.0', { commit: elsewhere });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /was published from \w+, which is not on this branch/);
  assert.deepEqual(calls, []);
});

test('tags nothing when the published commit holds another version', async () => {
  const first = git('rev-list', '--max-parents=0', 'HEAD');
  write('packages/a/package.json', { name: '@scope/a', version: '1.2.0' });
  write('packages/a/CHANGELOG.md', `# @scope/a\n\n## 1.2.0\n\n- Newer.\n\n${changelog}`);
  commit('chore: release 1.2.0');
  registry.set('@scope/a@1.2.0', { commit: first });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /packages\/a\/package\.json is not at 1\.2\.0/);
  assert.deepEqual(calls, []);
});

test('tags nothing when the changelog has no entry for the version', async () => {
  write('packages/a/package.json', { name: '@scope/a', version: '1.2.0' });
  const bumped = commit('chore: bump without a changelog entry');
  registry.set('@scope/a@1.2.0', { commit: bumped });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /CHANGELOG\.md has no 1\.2\.0 entry/);
  assert.deepEqual(calls, []);
});

test('fails on a registry error rather than reading it as unapproved', async () => {
  registry.set('@scope/a@1.1.0', { commit: release, status: 500 });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /@scope\/a@1\.1\.0: npm answered 500/);
  assert.deepEqual(calls, []);
});

test('fails on an attestation error rather than reading it as no provenance', async () => {
  registry.set('@scope/a@1.1.0', { commit: release, attestationStatus: 503 });
  const { code, stdout, calls } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /npm answered 503 for its attestations/);
  assert.doesNotMatch(stdout, /tag it by hand/);
  assert.deepEqual(calls, []);
});

test('creates the other releases when one fails, and names them in the outputs', async () => {
  const released = releaseB();
  registry.set('@scope/a@1.1.0', { commit: release });
  registry.set('b@2.0.0', { commit: released });
  const { code, stdout, calls, output } = await run({ GH_FAIL: '@scope/a@1.1.0' });
  assert.equal(code, 1);
  assert.match(stdout, /Could not create the release @scope\/a@1\.1\.0/);
  assert.deepEqual(
    calls.map((call) => call.args.split(' ')[2]),
    ['b@2.0.0'],
  );
  assert.equal(output, 'published=true\npublished-packages=[{"name":"b","version":"2.0.0"}]\n');
});

test('releases a version with a hyphen as a prerelease', async () => {
  write('packages/a/package.json', { name: '@scope/a', version: '2.0.0-next.0' });
  write('packages/a/CHANGELOG.md', `# @scope/a\n\n## 2.0.0-next.0\n\n- Next.\n\n${changelog}`);
  const next = commit('chore: prerelease');
  registry.set('@scope/a@2.0.0-next.0', { commit: next });
  const { code, calls } = await run();
  assert.equal(code, 0);
  assert.match(calls[0]?.args ?? '', / --prerelease /);
});

test('creates nothing on a dry run', async () => {
  registry.set('@scope/a@1.1.0', { commit: release });
  const { code, stdout, calls, output } = await run({ DRY_RUN: 'true' });
  assert.equal(code, 0);
  assert.match(stdout, new RegExp(`Would tag v1\\.1\\.0 at ${release}`));
  assert.deepEqual(calls, []);
  assert.equal(output, 'published=false\npublished-packages=[]\n');
});

test('refuses a dry-run value other than true or false', async () => {
  registry.set('@scope/a@1.1.0', { commit: release });
  const { code, stdout, calls } = await run({ DRY_RUN: 'True' });
  assert.equal(code, 1);
  assert.match(stdout, /dry-run must be true or false, not 'True'/);
  assert.deepEqual(calls, []);
});

test('fails on a shallow clone', async () => {
  const shallow = path.join(root, `shallow-${path.basename(repo)}`);
  execFileSync('git', ['clone', '--quiet', '--depth=1', `file://${repo}`, shallow]);
  repo = shallow;
  const { code, stdout } = await run();
  assert.equal(code, 1);
  assert.match(stdout, /fetch-depth: 0/);
});
