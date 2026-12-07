import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

interface Report {
  judged: Array<RunJob>;
  errors: Array<string>;
}

interface RunJob {
  name: string;
  conclusion: string | null;
  status?: string;
}

const dir = mkdtempSync(path.join(tmpdir(), 'check-needs-'));
after(() => {
  rmSync(dir, { recursive: true, force: true });
});

function check(
  workflowJobs: Record<string, { name?: string; uses?: string }>,
  runJobs: Array<RunJob>,
  needs: Array<string>,
): { judged: Array<string>; errors: Array<string> } {
  const workflow = path.join(dir, 'workflow.json');
  writeFileSync(workflow, JSON.stringify(workflowJobs));
  const result = spawnSync(
    'jq',
    ['-c', '-f', path.join(import.meta.dirname, 'check.jq'), '--slurpfile', 'workflow', workflow],
    {
      input: JSON.stringify(runJobs),
      encoding: 'utf8',
      env: {
        ...process.env,
        NEEDS: JSON.stringify(Object.fromEntries(needs.map((key) => [key, { result: 'success' }]))),
      },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout) as Report;
  return {
    judged: report.judged.map((job) => `${job.name}: ${String(job.conclusion)}`).toSorted(),
    errors: report.errors,
  };
}

const workflow = {
  'build-and-test': { name: 'Build and test ${{ matrix.node }} on ${{ matrix.os }}' },
  docs: { name: 'Docs site' },
  'ci-ok': { name: 'CI OK' },
};

test('fails on a matrix leg cancelled before a runner picked it up', () => {
  const { errors } = check(
    workflow,
    [
      { name: 'Build and test 24 on macos-26', conclusion: 'success' },
      { name: 'Build and test 26 on macos-26', conclusion: 'cancelled' },
      { name: 'Docs site', conclusion: 'success' },
    ],
    ['build-and-test', 'docs'],
  );
  assert.deepEqual(errors, ['Build and test 26 on macos-26: cancelled']);
});

test('passes when every leg succeeded', () => {
  const { judged, errors } = check(
    workflow,
    [
      { name: 'Build and test 24 on macos-26', conclusion: 'success' },
      { name: 'Build and test 26 on macos-26', conclusion: 'success' },
      { name: 'Docs site', conclusion: 'success' },
      { name: 'CI OK', conclusion: null, status: 'in_progress' },
    ],
    ['build-and-test', 'docs'],
  );
  assert.deepEqual(judged, [
    'Build and test 24 on macos-26: success',
    'Build and test 26 on macos-26: success',
    'Docs site: success',
  ]);
  assert.deepEqual(errors, []);
});

test('never judges a job outside needs', () => {
  const { judged, errors } = check(
    workflow,
    [
      { name: 'Build and test 26 on macos-26', conclusion: 'cancelled' },
      { name: 'Docs site', conclusion: 'success' },
    ],
    ['docs'],
  );
  assert.deepEqual(judged, ['Docs site: success']);
  assert.deepEqual(errors, []);
});

test('fails closed on a needed job missing from the run', () => {
  const { errors } = check(
    workflow,
    [{ name: 'Docs site', conclusion: 'success' }],
    ['docs', 'build-and-test', 'lint'],
  );
  assert.deepEqual(errors, [
    'build-and-test matched no job in the run',
    'lint matched no job in the run',
  ]);
});

test('matches an unnamed job by its key, with or without matrix values', () => {
  const { judged } = check(
    { test: {}, 'test-e2e': {} },
    [
      { name: 'test', conclusion: 'success' },
      { name: 'test (ubuntu, 24)', conclusion: 'success' },
      { name: 'test-e2e', conclusion: 'success' },
    ],
    ['test'],
  );
  assert.deepEqual(judged, ['test (ubuntu, 24): success', 'test: success']);
});

test('matches a name that GitHub appends matrix values to', () => {
  const { judged } = check(
    { lint: { name: 'Lint' } },
    [{ name: 'Lint (ubuntu)', conclusion: 'success' }],
    ['lint'],
  );
  assert.deepEqual(judged, ['Lint (ubuntu): success']);
});

test('matches the jobs of a reusable workflow', () => {
  const { judged } = check(
    { deploy: { name: 'Deploy', uses: './.github/workflows/deploy.yml' } },
    [
      { name: 'Deploy / build', conclusion: 'success' },
      { name: 'Deploy (prod) / publish', conclusion: 'success' },
    ],
    ['deploy'],
  );
  assert.deepEqual(judged, ['Deploy (prod) / publish: success', 'Deploy / build: success']);
});

test('matches regex metacharacters in a name literally', () => {
  const { judged, errors } = check(
    { build: { name: 'Build [x] (${{ matrix.target }}) +1' } },
    [
      { name: 'Build [x] (web) +1', conclusion: 'success' },
      { name: 'Build x (web) 1', conclusion: 'failure' },
    ],
    ['build'],
  );
  assert.deepEqual(judged, ['Build [x] (web) +1: success']);
  assert.deepEqual(errors, ['Build x (web) 1 matches no job in the workflow file']);
});

test('matches an expression containing braces', () => {
  const { judged } = check(
    { fmt: { name: "Format ${{ format('{0}', matrix.dir) }}" } },
    [{ name: 'Format src', conclusion: 'success' }],
    ['fmt'],
  );
  assert.deepEqual(judged, ['Format src: success']);
});

test('gives a run job to the most literal name, so a templated one never claims the gate', () => {
  const { judged, errors } = check(
    { any: { name: '${{ matrix.name }}' }, 'ci-ok': { name: 'CI OK' } },
    [
      { name: 'alpha', conclusion: 'success' },
      { name: 'CI OK', conclusion: null, status: 'in_progress' },
    ],
    ['any'],
  );
  assert.deepEqual(judged, ['alpha: success']);
  assert.deepEqual(errors, []);
});

test('matches a name whose expression came out empty, which GitHub trims', () => {
  const { judged, errors } = check(
    { ios: { name: "iOS ${{ matrix.ft && '(free-threading)' || '' }}" } },
    [
      { name: 'iOS (free-threading)', conclusion: 'success' },
      { name: 'iOS', conclusion: 'cancelled' },
    ],
    ['ios'],
  );
  assert.deepEqual(judged, ['iOS (free-threading): success', 'iOS: cancelled']);
  assert.deepEqual(errors, ['iOS: cancelled']);
});

test('fails closed on a run job no name in the workflow file claims', () => {
  const { errors } = check(
    workflow,
    [
      { name: 'Docs site', conclusion: 'success' },
      { name: 'Something else', conclusion: 'success' },
    ],
    ['docs'],
  );
  assert.deepEqual(errors, ['Something else matches no job in the workflow file']);
});

test('passes a job that a needed reusable workflow skipped', () => {
  const { errors } = check(
    { docs: { name: 'Docs', uses: './.github/workflows/docs.yml' } },
    [
      { name: 'Docs / Build', conclusion: 'success' },
      { name: 'Docs / Check HTML IDs', conclusion: 'skipped' },
    ],
    ['docs'],
  );
  assert.deepEqual(errors, []);
});

const fakeBin = path.join(dir, 'bin');
mkdirSync(fakeBin);
// $FAKE_FAILS counts every call, the workflow file's included.
writeFileSync(
  path.join(fakeBin, 'gh'),
  `#!/usr/bin/env bash
echo "\${*: -1}" >> "$GH_LOG"
if [ "$(wc -l < "$GH_LOG")" -le "$FAKE_FAILS" ]; then echo "$FAKE_ERROR" >&2; exit 1; fi
case "\${*: -1}" in
  */contents/*) cat "$FAKE_WORKFLOW" ;;
  *)
    n="$(grep -c /jobs "$GH_LOG")"
    while [ ! -f "$FAKE_JOBS/$n.json" ]; do n=$((n - 1)); done
    cat "$FAKE_JOBS/$n.json"
    ;;
esac
`,
  { mode: 0o755 },
);
// The workflow file is served as JSON, which is YAML too.
writeFileSync(path.join(fakeBin, 'yq'), '#!/usr/bin/env bash\nexec jq "${@: -1}"\n', {
  mode: 0o755,
});
writeFileSync(path.join(fakeBin, 'sleep'), '#!/usr/bin/env bash\necho "$1" >> "$SLEEP_LOG"\n', {
  mode: 0o755,
});

type AttemptJob = RunJob & { run_attempt: number };

/** The jobs an attempt lists. */
function attempt(number: number, jobs: Array<RunJob>): Array<AttemptJob> {
  return jobs.map((job) => ({ ...job, run_attempt: number }));
}

interface GateOptions {
  attempt: number;
  /** What each jobs call lists, across all attempts; the last repeats. */
  responses?: Array<Array<AttemptJob>>;
  needs?: Record<string, string>;
  /** How many API calls fail first, and with what. */
  fails?: number;
  error?: string;
}

interface Gate {
  status: number | null;
  stdout: string;
  stderr: string;
  /** Each API call's path, in order. */
  calls: Array<string>;
  sleeps: number;
}

let runs = 0;

function gate(options: GateOptions): Gate {
  runs += 1;
  const work = path.join(dir, `run-${runs}`);
  mkdirSync(path.join(work, 'jobs'), { recursive: true });
  writeFileSync(path.join(work, 'workflow.json'), JSON.stringify({ jobs: workflow }));
  writeFileSync(path.join(work, 'gh.log'), '');
  writeFileSync(path.join(work, 'sleep.log'), '');
  for (const [index, jobs] of (options.responses ?? []).entries()) {
    writeFileSync(path.join(work, 'jobs', `${index + 1}.json`), JSON.stringify([{ jobs }]));
  }
  const needs = options.needs ?? { 'build-and-test': 'success', docs: 'success' };
  const result = spawnSync('bash', [path.join(import.meta.dirname, 'check.sh')], {
    encoding: 'utf8',
    env: {
      PATH: [fakeBin, process.env['PATH']].join(path.delimiter),
      NEEDS: JSON.stringify(
        Object.fromEntries(Object.entries(needs).map(([key, value]) => [key, { result: value }])),
      ),
      RUNNER_TEMP: work,
      GITHUB_ACTION_PATH: import.meta.dirname,
      GITHUB_WORKFLOW_REF: 'owner/repo/.github/workflows/ci.yml@refs/heads/main',
      GITHUB_WORKFLOW_SHA: 'abc',
      GITHUB_REPOSITORY: 'owner/repo',
      GITHUB_RUN_ID: '1',
      GITHUB_RUN_ATTEMPT: String(options.attempt),
      GH_LOG: path.join(work, 'gh.log'),
      SLEEP_LOG: path.join(work, 'sleep.log'),
      FAKE_WORKFLOW: path.join(work, 'workflow.json'),
      FAKE_JOBS: path.join(work, 'jobs'),
      FAKE_FAILS: String(options.fails ?? 0),
      FAKE_ERROR: options.error ?? '',
    },
  });
  const lines = (file: string): Array<string> =>
    readFileSync(path.join(work, file), 'utf8').split('\n').filter(Boolean);
  return {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr,
    calls: lines('gh.log'),
    sleeps: lines('sleep.log').length,
  };
}

const firstAttempt = attempt(1, [
  { name: 'Build and test 24 on macos-26', conclusion: 'failure' },
  { name: 'Build and test 26 on macos-26', conclusion: 'success' },
  { name: 'Docs site', conclusion: 'success' },
  { name: 'CI OK', conclusion: 'failure' },
]);

test('judges a first attempt without waiting', () => {
  const { status, stdout, calls, sleeps } = gate({
    attempt: 1,
    responses: [
      attempt(1, [
        { name: 'Build and test 24 on macos-26', conclusion: 'success' },
        { name: 'Docs site', conclusion: 'success' },
        { name: 'CI OK', conclusion: null, status: 'in_progress' },
      ]),
    ],
  });
  assert.equal(status, 0, stdout);
  assert.deepEqual(calls, [
    'repos/owner/repo/contents/.github/workflows/ci.yml?ref=abc',
    'repos/owner/repo/actions/runs/1/jobs?filter=all&per_page=100',
  ]);
  assert.equal(sleeps, 0);
});

test('waits for the jobs a re-run carries over, then judges its own attempt', () => {
  const rerun = attempt(2, [
    { name: 'CI OK', conclusion: null, status: 'in_progress' },
    { name: 'Build and test 24 on macos-26', conclusion: 'success' },
  ]);
  const leg = attempt(2, [{ name: 'Build and test 26 on macos-26', conclusion: 'success' }]);
  const docs = attempt(2, [{ name: 'Docs site', conclusion: 'success' }]);
  const { status, stdout, calls, sleeps } = gate({
    attempt: 2,
    responses: [
      [...firstAttempt, ...rerun],
      [...firstAttempt, ...rerun, ...leg],
      [...firstAttempt, ...rerun, ...leg, ...docs],
    ],
  });
  assert.equal(status, 0, stdout);
  assert.equal(calls.length, 4);
  assert.equal(sleeps, 2);
  assert.match(stdout, /^Docs site: success$/m);
});

test('fails on a cancelled leg that a re-run of another job carries over late', () => {
  const first = attempt(1, [
    { name: 'Build and test 24 on macos-26', conclusion: 'failure' },
    { name: 'Build and test 26 on macos-26', conclusion: 'cancelled' },
    { name: 'Docs site', conclusion: 'success' },
  ]);
  const rerun = attempt(2, [{ name: 'Build and test 24 on macos-26', conclusion: 'success' }]);
  const { status, stdout } = gate({
    attempt: 2,
    responses: [
      [...first, ...rerun],
      [
        ...first,
        ...rerun,
        ...attempt(2, [
          { name: 'Build and test 26 on macos-26', conclusion: 'cancelled' },
          { name: 'Docs site', conclusion: 'success' },
        ]),
      ],
    ],
  });
  assert.equal(status, 1);
  assert.match(stdout, /^::error::Build and test 26 on macos-26: cancelled$/m);
});

test('judges its own attempt alone once a job an earlier attempt ran never shows up', () => {
  const regenerated = attempt(2, [
    { name: 'Build and test 26 on macos-26', conclusion: 'success' },
    { name: 'Build and test 28 on macos-26', conclusion: 'success' },
    { name: 'Docs site', conclusion: 'success' },
    { name: 'CI OK', conclusion: null, status: 'in_progress' },
  ]);
  const { status, stdout, sleeps } = gate({
    attempt: 2,
    responses: [[...firstAttempt, ...regenerated]],
  });
  assert.equal(status, 0, stdout);
  assert.equal(sleeps, 11);
  assert.match(
    stdout,
    /^::warning::Build and test 24 on macos-26 ran in an earlier attempt, but this one does not list it$/m,
  );
  assert.doesNotMatch(stdout, /24 on macos-26: failure/);
});

test('retries an API call that fails with a server error', () => {
  const { status, stdout, calls, sleeps } = gate({
    attempt: 1,
    responses: [attempt(1, [{ name: 'Docs site', conclusion: 'success' }])],
    needs: { docs: 'success' },
    fails: 2,
    error: 'gh: HTTP 504',
  });
  assert.equal(status, 0, stdout);
  assert.equal(calls.length, 4);
  assert.equal(sleeps, 2);
});

test('gives up, naming the call, after three server errors', () => {
  const { status, stderr, calls } = gate({
    attempt: 1,
    fails: 3,
    error: 'gh: HTTP 502',
  });
  assert.equal(status, 1);
  assert.equal(calls.length, 3);
  assert.match(
    stderr,
    /^::error::gh api repos\/owner\/repo\/contents\/\.github\/workflows\/ci\.yml\?ref=abc failed: gh: HTTP 502$/m,
  );
});

test('fails at once on an API error a retry will not clear', () => {
  const { status, stderr, calls, sleeps } = gate({
    attempt: 1,
    fails: 1,
    error: 'gh: Resource not accessible by integration (HTTP 403)',
  });
  assert.equal(status, 1);
  assert.equal(calls.length, 1);
  assert.equal(sleeps, 0);
  assert.match(
    stderr,
    /^::error::gh api .+ failed: gh: Resource not accessible by integration \(HTTP 403\)$/m,
  );
});

test('fails on a needed job that did not succeed, without calling the API', () => {
  const { status, stdout, calls } = gate({
    attempt: 1,
    needs: { docs: 'failure' },
  });
  assert.equal(status, 1);
  assert.match(stdout, /^::error::docs: failure$/m);
  assert.deepEqual(calls, []);
});
