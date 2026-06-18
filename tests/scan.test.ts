import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { openPorts, scanPort, scanRange } from '../src/scan.ts';

function listen(server: net.Server): Promise<number> {
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address === null || typeof address === 'string') {
        reject(new Error('no address'));
        return;
      }
      resolve(address.port);
    });
  });
}

function close(server: net.Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
}

async function closedPort(): Promise<number> {
  const server = net.createServer();
  const port = await listen(server);
  await close(server);
  return port;
}

test('detects an open port', async () => {
  const server = net.createServer();
  const port = await listen(server);
  try {
    const result = await scanPort('127.0.0.1', port, 250);
    assert.equal(result.open, true);
    assert.equal(result.port, port);
  } finally {
    await close(server);
  }
});

test('keeps range results in input order', async () => {
  const server = net.createServer();
  const openPort = await listen(server);
  const closed = await closedPort();
  try {
    const results = await scanRange('127.0.0.1', [closed, openPort], { concurrency: 2, timeoutMs: 250 });
    assert.equal(results[0].open, false);
    assert.equal(results[1].open, true);
    assert.deepEqual(openPorts(results), [openPort]);
  } finally {
    await close(server);
  }
});

test('returns an empty result for no ports', async () => {
  const results = await scanRange('127.0.0.1', [], { concurrency: 2, timeoutMs: 100 });
  assert.deepEqual(results, []);
});

test('rejects a zero concurrency cap', async () => {
  await assert.rejects(scanRange('127.0.0.1', [1], { concurrency: 0, timeoutMs: 100 }), /concurrency/);
});
