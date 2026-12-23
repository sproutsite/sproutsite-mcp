import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

// Tests run from dist/test/, so the repository root is two levels up.
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('server.json for the MCP Registry matches the release version and the public endpoint', () => {
  const server = JSON.parse(read('server.json'));
  const { version } = JSON.parse(read('package.json'));

  assert.equal(server.version, version, 'server.json version must equal package.json version');
  assert.equal(server.version, read('VERSION').trim(), 'server.json version must equal VERSION');
  assert.equal(server.name, 'dev.sproutsite/mcp');
  assert.ok(server.description.length <= 100, 'the registry allows at most 100 characters');
  assert.deepEqual(server.remotes, [{ type: 'streamable-http', url: 'https://mcp.sproutsite.dev/mcp' }]);
});
