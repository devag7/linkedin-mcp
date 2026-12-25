/** Isolated, locked publishing CLI. Never installed into the shipped package. */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

export const publisherNpmVersion = '12.2.1';
// npm 12.2.1 already bundles the earlier brace-expansion and http-cache-semantics
// fixes. These replacements cover what it still lacks. postcss-selector-parser
// 7.1.8 fixes GHSA-67xj-gfww-g738 (quadratic selector parsing); npm 12.2.3, the
// latest, still bundles 7.1.6.
export const bundlePatches = {
  glob: ['13.0.6', '14.0.7'],
  'ip-address': ['10.7.2', '10.7.5'],
  minimatch: ['10.2.5', '11.0.10'],
  'path-scurry': ['2.0.2', '3.0.0'],
  'postcss-selector-parser': ['7.1.6', '7.1.8'],
  semver: ['7.8.5', '7.8.6'],
  undici: ['6.29.0', '6.29.1'],
};
// Major replacements whose declared dependencies legitimately differ from the
// bundled version. Every other replacement must keep identical requirements.
export const bundleDependencyChanges = {
  glob: { minimatch: '^11.0.5', minipass: '^7.1.3', 'path-scurry': '^3.0.0' },
  minimatch: { 'brace-expansion': '^5.0.12', '@isaacs/nonrecursive-glob-match': '^1.1.0' },
  // 7.1.8 drops cssesc and keeps util-deprecate.
  'postcss-selector-parser': { 'util-deprecate': '^1.0.2' },
};
// New modules required by the replacements, copied into the bundle beside them.
export const bundleAdditions = { '@isaacs/nonrecursive-glob-match': '1.1.0' };
// Reviewed, publisher-only audit exceptions. npm 12.2.1 bundles tar 7.5.22 and
// every advisory below is fixed only in tar 8.0.2+, which npm cannot load (tar 8
// changed its stream API; npm pack/publish fail with it). The advisories concern
// extracting hostile archives. This CLI only reads the tarball this workflow
// packed itself, so the exposure is accepted until npm bundles a fixed tar.
// The exception is pinned to tar 7.5.22: any other tar version, any other
// package, or any advisory not listed here still fails the release.
// promzard 4.0.0 (GHSA-fc4x-77cm-c82f, code injection through prompt context
// names) has no fixed release; every version up to 4.0.0 is affected. npm loads
// it only through init-package-json for `npm init`, which this CLI never runs:
// the workflow calls it only to publish the tarball it packed. Pinned to 4.0.0
// like the tar exception, so a new advisory or version still fails the release.
export const acceptedAdvisories = {
  promzard: { version: '4.0.0', ids: ['GHSA-fc4x-77cm-c82f'] },
  tar: { version: '7.5.22', ids: [
    'GHSA-25mm-r35j-6hgm',
    'GHSA-mhqm-9wj8-w7r4',
    'GHSA-jmj2-9c5q-vw73',
    'GHSA-hqgx-p3r3-2cfg',
    'GHSA-gvrf-jx37-rjv5',
    'GHSA-6wwr-g865-f46r',
    'GHSA-4pf9-5fpx-xmr6',
    'GHSA-3wwj-8j6r-q339',
    'GHSA-98v3-7xjr-fg83',
    'GHSA-wpwg-r92p-fjjh',
    'GHSA-rgjp-p5j7-w36x',
    'GHSA-qv2w-fc3h-pm27',
    'GHSA-p96f-8xj2-g85p',
    'GHSA-mpg7-vg3p-wc3m',
    'GHSA-ffhw-4r4q-5cwv',
    'GHSA-7c32-79xj-j3jp',
    'GHSA-72fp-85cc-g945',
    'GHSA-ph3c-p786-j4rp',
    'GHSA-xm6h-2993-3ch9',
    'GHSA-9hmx-4f52-v64x',
    'GHSA-9239-v992-p74f',
    'GHSA-5qxq-cgm8-6j7r',
    'GHSA-343g-5v7x-x325',
  ] },
};
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

export function hardenPublisherCache(root) {
  const target = path.join(fs.realpathSync(root), 'node_modules/npm/node_modules/http-cache-semantics');
  assert.ok(fs.lstatSync(target).isDirectory());
  assert.equal(fs.realpathSync(target), target, 'Publisher aliases are forbidden');
  const index = path.join(target, 'index.js');
  assert.ok(fs.lstatSync(index).isFile());
  const source = fs.readFileSync(index);
  assert.equal(createHash('sha256').update(source).digest('hex'),
    'ede1cc404a492fa348eb9d97a3007a0d72aa717bd22cd86a56bd0824c19729ca',
    'Unexpected upstream cache-policy bytes; review before installing a guard');
  const guard = fileURLToPath(new URL('../tools/release-publisher/cache-policy-guard.cjs', import.meta.url));
  // The exact upstream file stays intact beside a small, separately reviewed wrapper.
  fs.writeFileSync(path.join(target, 'upstream.cjs'), source, { flag: 'wx' });
  fs.copyFileSync(guard, path.join(target, 'publisher-guard.cjs'), fs.constants.COPYFILE_EXCL);
  fs.writeFileSync(index, "module.exports = require('./publisher-guard.cjs')(require('./upstream.cjs'));\n");
  verifyPublisherCache(target);
}

export function verifyPublisherCache(target) {
  const CachePolicy = createRequire(import.meta.url)(path.join(target, 'index.js'));
  const request = { url: 'https://synthetic.invalid/item', method: 'GET', headers: { host: 'synthetic.invalid' } };
  const prohibited = [
    { 'set-cookie': 'synthetic' },
    { 'set-cookie': 'synthetic', 'cache-control': 'immutable' },
    { 'cache-control': 'max-age=0, proxy-revalidate' },
    { 'cache-control': 'no-cache, stale-while-revalidate=1000' },
    { 'cache-control': 'no-store' },
    { 'cache-control': 'private' },
  ];
  for (const extra of prohibited) {
    const headers = { ...extra, 'cache-control': `${extra['cache-control'] ?? 'max-age=60'}, stale-while-revalidate=1000, stale-if-error=1000` };
    const policy = new CachePolicy(request, { status: 200, headers }, { shared: true });
    for (const candidate of [policy, CachePolicy.fromObject(policy.toObject())]) {
      candidate.now = () => candidate._responseTime + 5000;
      const next = { ...request, headers: { ...request.headers, 'cache-control': 'max-stale=100000' } };
      assert.equal(candidate.satisfiesWithoutRevalidation(next), false, 'Publisher cache prohibition was bypassed');
      assert.equal(candidate.evaluateRequest(next).response, undefined);
      assert.equal(candidate.useStaleWhileRevalidate(), false);
      assert.equal(candidate.revalidatedPolicy(next, { status: 500, headers: {} }).modified, true,
        'An upstream error must not reuse a protected cached response');
    }
  }
  for (const control of ['max-age=60', 'max-age=0', 'max-age=0, public']) {
    const policy = new CachePolicy(request, { status: 200, headers: { 'cache-control': control } }, { shared: true });
    policy.now = () => policy._responseTime + 5000;
    assert.equal(policy.satisfiesWithoutRevalidation({ ...request, headers: { ...request.headers, 'cache-control': 'max-stale=100000' } }), true);
  }
  const ordinary = new CachePolicy(request, { status: 200, headers: { 'cache-control': 'max-age=0, stale-if-error=1000, stale-while-revalidate=1000' } }, { shared: true });
  ordinary.now = () => ordinary._responseTime + 5000;
  assert.equal(ordinary.useStaleWhileRevalidate(), true);
  assert.equal(ordinary.revalidatedPolicy(request, { status: 500, headers: {} }).modified, false);
}

export function patchPublisherBundles(root) {
  root = fs.realpathSync(root);
  const modules = path.join(root, 'node_modules');
  assert.equal(read(path.join(modules, 'npm/package.json')).version, publisherNpmVersion);
  const lockPath = path.join(root, 'package-lock.json');
  const lock = read(lockPath);
  // Validate every replacement before mutating anything. npm ignores overrides
  // for bundled modules; apply the separately locked upstream patches explicitly.
  const replacements = Object.entries(bundlePatches).map(([name, [before, after]]) => {
    const source = path.join(modules, name);
    const target = path.join(modules, 'npm/node_modules', name);
    for (const dir of [source, target]) {
      assert.ok(fs.lstatSync(dir).isDirectory(), 'Publisher module must be a directory');
      assert.equal(fs.realpathSync(dir), dir, 'Publisher aliases are forbidden');
    }
    const oldPackage = read(path.join(target, 'package.json'));
    const newPackage = read(path.join(source, 'package.json'));
    assert.equal(oldPackage.name, name);
    assert.equal(newPackage.name, name);
    assert.equal(oldPackage.version, before);
    assert.equal(newPackage.version, after);
    assert.deepEqual(newPackage.dependencies ?? {}, bundleDependencyChanges[name] ?? oldPackage.dependencies ?? {},
      `Unreviewed dependency change for ${name}`);
    assert.equal(lock.packages[`node_modules/npm/node_modules/${name}`].version, before);
    const entry = lock.packages[`node_modules/${name}`];
    assert.equal(entry.version, after);
    assert.ok(entry.integrity.startsWith('sha512-'));
    return { name, source, target, entry };
  });
  const additions = Object.entries(bundleAdditions).map(([name, version]) => {
    const source = path.join(modules, name);
    const target = path.join(modules, 'npm/node_modules', name);
    assert.ok(fs.lstatSync(source).isDirectory(), 'Publisher module must be a directory');
    assert.equal(fs.realpathSync(source), source, 'Publisher aliases are forbidden');
    assert.equal(fs.existsSync(target), false, `Bundled ${name} already exists; review before adding`);
    assert.equal(lock.packages[`node_modules/npm/node_modules/${name}`], undefined);
    const pkg = read(path.join(source, 'package.json'));
    assert.equal(pkg.name, name);
    assert.equal(pkg.version, version);
    const entry = lock.packages[`node_modules/${name}`];
    assert.equal(entry.version, version);
    assert.ok(entry.integrity.startsWith('sha512-'));
    return { name, source, target, entry };
  });
  for (const { name, source, target, entry } of replacements) {
    fs.rmSync(target, { recursive: true });
    fs.cpSync(source, target, { recursive: true });
    // Audit the installed tree, not the superseded bundled versions. This lock is
    // a disposable installation receipt; the repository lock stays unchanged.
    lock.packages[`node_modules/npm/node_modules/${name}`] = { ...entry, inBundle: true };
  }
  for (const { name, source, target, entry } of additions) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.cpSync(source, target, { recursive: true });
    lock.packages[`node_modules/npm/node_modules/${name}`] = { ...entry, inBundle: true };
  }
  fs.writeFileSync(lockPath, JSON.stringify(lock, null, 2) + '\n');
}

/** Every replaced or added module must resolve its dependencies inside npm's bundle. */
export function verifyBundleDependencies(root) {
  root = fs.realpathSync(root);
  const bundle = path.join(root, 'node_modules/npm/node_modules');
  const semver = createRequire(path.join(bundle, 'semver', 'package.json'))('./index.js');
  for (const name of [...Object.keys(bundlePatches), ...Object.keys(bundleAdditions)]) {
    const dependencies = read(path.join(bundle, name, 'package.json')).dependencies ?? {};
    for (const [dependency, range] of Object.entries(dependencies)) {
      const dir = path.join(bundle, dependency);
      assert.ok(fs.lstatSync(dir, { throwIfNoEntry: false })?.isDirectory(), `${name} needs bundled ${dependency}`);
      assert.equal(fs.realpathSync(dir), dir, 'Publisher aliases are forbidden');
      const { version } = read(path.join(dir, 'package.json'));
      assert.ok(semver.satisfies(version, range), `${name} needs ${dependency}@${range}, bundle has ${version}`);
    }
  }
}

/** Fails on any production advisory outside the reviewed exceptions above. */
export function checkAudit(report, root) {
  const bundle = path.join(root, 'node_modules/npm/node_modules');
  const problems = [];
  for (const [name, vuln] of Object.entries(report.vulnerabilities ?? {})) {
    const direct = vuln.via.filter((via) => typeof via !== 'string');
    // Entries that are vulnerable only through another listed package are judged there.
    if (direct.length === 0) continue;
    const accepted = acceptedAdvisories[name];
    const version = accepted && read(path.join(bundle, name, 'package.json')).version;
    for (const via of direct) {
      const id = String(via.url ?? '').split('/').pop();
      if (!accepted || version !== accepted.version || !accepted.ids.includes(id)) {
        problems.push(`${name}: ${id || via.title}`);
      }
    }
  }
  assert.deepEqual(problems, [], `Unreviewed publisher advisories:\n${problems.join('\n')}`);
}

export function installPublisher(destination) {
  assert.ok(path.isAbsolute(destination), 'Publisher destination must be absolute');
  fs.mkdirSync(destination); // Refuse an existing directory, including aliases.
  const source = fileURLToPath(new URL('../tools/release-publisher/', import.meta.url));
  for (const name of ['package.json', 'package-lock.json']) {
    fs.copyFileSync(path.join(source, name), path.join(destination, name));
  }
  const bootstrap = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  execFileSync(bootstrap, ['ci', '--prefix', destination, '--engine-strict', '--ignore-scripts', '--omit=dev', '--no-audit', '--no-fund'], { stdio: 'inherit' });
  patchPublisherBundles(destination);
  verifyBundleDependencies(destination);
  hardenPublisherCache(destination);
  const cli = path.join(destination, 'node_modules/npm/bin/npm-cli.js');
  const audit = spawnSync(process.execPath, [cli, 'audit', '--json', '--prefix', destination, '--omit=dev'], { encoding: 'utf8' });
  assert.ok(audit.stdout, `npm audit produced no report: ${audit.stderr}`);
  checkAudit(JSON.parse(audit.stdout), fs.realpathSync(destination));
  execFileSync(process.execPath, [cli, '--version'], { stdio: 'inherit' });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  installPublisher(process.argv[2]);
}
