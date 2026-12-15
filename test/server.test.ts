import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { createServer, type Server } from 'node:http';
import { test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { Documentation } from '../src/documentation.js';
import { createHttpServer } from '../src/http.js';
import { loadSnapshot, validateSnapshot, type Document } from '../src/snapshot.js';
import { trackingConfigFromEnv } from '../src/tracking.js';
import { exerciseClient } from './client-smoke.js';
import { fixture as snapshot, fixtureSchema, writeFixture } from './snapshot-fixture.js';

test('rejects unsupported schema versions and validates fields against the supplied schema', () => {
  assert.throws(() => validateSnapshot({ ...snapshot, schemaVersion: 2 }, fixtureSchema),
    /Unsupported Sproutsite snapshot schemaVersion 2\. Supported version: 1/);
  assert.throws(() => validateSnapshot({ ...snapshot, documents: [{ id: 'incomplete' }] }, fixtureSchema),
    /Invalid Sproutsite snapshot: snapshot\/documents\/0/);
});

test('uses the page heading for hero files even when a numbered section owns the hero ID', () => {
  const template = snapshot.documents[0];
  const section = template?.sections[0];
  assert.ok(template && section);
  for (const [locale, filename, heading] of [
    ['en', 'hero.md', 'Content and frontmatter'],
    ['de', 'hero.de.md', 'Inhalte und Frontmatter'],
  ] as const) {
    const pageId = 'documentation/content';
    const id = `${pageId}:${locale}`;
    const path = `src/content/pages/${pageId}`;
    const document: Document = {
      ...template, id, pageId, locale, heading,
      sections: [{
        ...section, id: 'page-hero', source: { path: `${path}/${filename}`, sha256: '0'.repeat(64) },
      }, {
        ...section, id: 'hero', source: { path: `${path}/02-${filename}`, sha256: '0'.repeat(64) },
      }],
    };
    const documentation = new Documentation({ ...snapshot, documents: [document] });
    const result = documentation.getDocument(id, undefined, { view: 'summary' });
    assert.ok(result && 'view' in result && result.view === 'summary');
    assert.deepEqual(result.sections.map(({ id, heading }) => ({ id, heading })), [
      { id: 'page-hero', heading },
      { id: 'hero', heading: 'hero' },
    ]);
  }
});

test('loads an external snapshot and verifies its provenance and notice digests', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'sproutsite-mcp-test-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const lock = writeFixture(directory);
  assert.deepEqual(loadSnapshot(directory), snapshot);

  const lockFile = join(directory, 'snapshot-lock.json');
  for (const mismatch of [{ commit: '2'.repeat(40) }, { sproutsiteVersion: '0.0.2' }]) {
    await writeFile(lockFile, JSON.stringify({ ...lock, ...mismatch }));
    assert.throws(() => loadSnapshot(directory), /does not match the expected provenance/);
  }
  await writeFile(lockFile, JSON.stringify(lock));

  const noticeFile = join(directory, 'snapshot', 'NOTICE');
  await writeFile(noticeFile, 'modified');
  assert.throws(() => loadSnapshot(directory), /NOTICE does not match its SHA-256/);

  const snapshotFile = join(directory, 'snapshot', 'snapshot.json');
  await writeFile(snapshotFile, JSON.stringify({ ...snapshot, source: { ...snapshot.source, dirty: true } }));
  assert.throws(() => loadSnapshot(directory), /must come from a clean Git checkout/);
});

test('serves all tools over Streamable HTTP and checks health, methods and origins', async (t) => {
  const version = '0.1.0';
  const server = createHttpServer(new Documentation(snapshot), version);
  server.listen(0, '127.0.0.1');
  t.after(() => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  const base = `http://127.0.0.1:${address.port}`;
  const landing = await fetch(base);
  assert.equal(landing.status, 200);
  assert.ok((await landing.text()).includes(`<p>Version ${version}</p>`));
  const head = await fetch(base, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('content-length'), landing.headers.get('content-length'));
  assert.equal(await head.text(), '');
  const health = await fetch(`${base}/healthz`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {
    status: 'ok', sproutsiteVersion: snapshot.sproutsiteVersion, sourceCommit: snapshot.source.commit,
  });
  const endpoint = new URL('/mcp', base);
  const unsupported = await fetch(endpoint);
  assert.equal(unsupported.status, 405);
  assert.equal(unsupported.headers.get('allow'), 'POST');
  await unsupported.body?.cancel();
  const forbidden = await fetch(endpoint, { method: 'POST', headers: { Origin: 'https://other.example' } });
  assert.equal(forbidden.status, 403);
  await forbidden.body?.cancel();
  await exerciseClient(endpoint, snapshot.sproutsiteVersion);
});

async function listen(server: Server) {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  assert.ok(address && typeof address === 'object');
  return `http://127.0.0.1:${address.port}`;
}

function closeServer(server: Server) {
  return new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

test('reads the optional Matomo settings', () => {
  assert.equal(trackingConfigFromEnv({}), undefined);
  assert.equal(trackingConfigFromEnv({ MATOMO_URL: ' ', MATOMO_SITE_ID: '4' }), undefined);
  const config = trackingConfigFromEnv({ MATOMO_URL: 'https://matomo.example/', MATOMO_SITE_ID: '4', MATOMO_TOKEN: '' });
  assert.equal(config?.endpoint.href, 'https://matomo.example/matomo.php');
  assert.equal(config?.siteId, '4');
  assert.equal(config?.token, undefined);
  assert.equal(trackingConfigFromEnv({ MATOMO_URL: 'https://matomo.example/stats', MATOMO_SITE_ID: '4' })?.endpoint.href,
    'https://matomo.example/stats/matomo.php');
  assert.throws(() => trackingConfigFromEnv({ MATOMO_URL: 'https://matomo.example' }), /MATOMO_SITE_ID/);
  assert.throws(() => trackingConfigFromEnv({ MATOMO_URL: 'ftp://matomo.example', MATOMO_SITE_ID: '4' }), /MATOMO_URL/);
});

test('reports clients, searches and retrievals to Matomo', async (t) => {
  const received: URLSearchParams[] = [];
  const matomo = createServer(async (request, response) => {
    let body = '';
    for await (const chunk of request) body += chunk;
    assert.equal(request.method, 'POST');
    assert.equal(request.url, '/matomo.php');
    received.push(new URLSearchParams(body));
    response.writeHead(204).end();
  });
  const matomoBase = await listen(matomo);
  t.after(() => closeServer(matomo));

  const server = createHttpServer(new Documentation(snapshot), '0.1.0', {
    endpoint: new URL('/matomo.php', matomoBase), siteId: '4', token: 'secret',
  });
  const base = await listen(server);
  t.after(() => closeServer(server));

  const client = new Client({ name: 'tracking-test', version: '2.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', base), {
    requestInit: { headers: { 'User-Agent': 'tracking-test-agent', 'X-Forwarded-For': '198.51.100.1, 203.0.113.7' } },
  }));
  await client.callTool({ name: 'search_documentation', arguments: { query: 'Accordion', limit: 1 } });
  await client.callTool({ name: 'get_document', arguments: { id: 'showcase/layout', view: 'summary' } });
  await client.callTool({ name: 'get_component', arguments: { name: 'NotAnExport', language: 'de' } });
  await client.close();

  for (let attempt = 0; received.length < 4 && attempt < 100; attempt++) await delay(20);
  const actions = received.map((params) => params.get('search') ?? `${params.get('e_c')}|${params.get('e_a')}|${params.get('e_n')}`);
  assert.deepEqual(actions.sort(), [
    'Accordion',
    'client|tracking-test|2.0.0',
    'get_component|NotAnExport|de · full · not found',
    'get_document|showcase/layout|auto · summary',
  ]);
  const search = received.find((params) => params.has('search'));
  assert.equal(search?.get('search_cat'), 'en');
  assert.equal(search?.get('search_count'), '1');
  for (const params of received) {
    assert.equal(params.get('idsite'), '4');
    assert.equal(params.get('rec'), '1');
    assert.equal(params.get('bots'), '1');
    assert.equal(params.get('ua'), 'tracking-test-agent');
    assert.equal(params.get('cip'), '203.0.113.7');
    assert.equal(params.get('token_auth'), 'secret');
    assert.match(String(params.get('url')), /^https:\/\/127\.0\.0\.1:\d+\/mcp$/);
  }
});

test('keeps serving when Matomo is unreachable', async (t) => {
  const server = createHttpServer(new Documentation(snapshot), '0.1.0', {
    endpoint: new URL('http://127.0.0.1:1/matomo.php'), siteId: '4',
  });
  const base = await listen(server);
  t.after(() => closeServer(server));
  const errors = t.mock.method(console, 'error', () => {});
  const client = new Client({ name: 'tracking-test', version: '2.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL('/mcp', base)));
  const response = await client.callTool({ name: 'search_documentation', arguments: { query: 'Accordion' } });
  assert.equal(response.isError, undefined);
  await client.close();
  for (let attempt = 0; errors.mock.callCount() < 2 && attempt < 100; attempt++) await delay(20);
  assert.equal(errors.mock.callCount(), 2);
  assert.ok(errors.mock.calls.every(({ arguments: [message] }) => String(message).startsWith('Matomo tracking failed')));
});
