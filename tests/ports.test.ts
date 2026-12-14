import test from 'node:test';
import assert from 'node:assert/strict';
import { expandPortRange, formatPortRange, parsePortRange } from '../src/ports.ts';

test('parses a single port', () => {
  assert.deepEqual(parsePortRange('8080'), { start: 8080, end: 8080 });
});

test('parses an inclusive range', () => {
  assert.deepEqual(parsePortRange('8000-8002'), { start: 8000, end: 8002 });
});

test('expands a range in order', () => {
  assert.deepEqual(expandPortRange({ start: 8000, end: 8002 }), [8000, 8001, 8002]);
});

test('formats a range', () => {
  assert.equal(formatPortRange({ start: 8000, end: 8002 }), '8000-8002');
});

test('formats a single port', () => {
  assert.equal(formatPortRange({ start: 8080, end: 8080 }), '8080');
});

test('rejects reversed ranges', () => {
  assert.throws(() => parsePortRange('9000-8000'), /start must be/);
});

test('rejects oversized ranges', () => {
  assert.throws(() => parsePortRange('1-5000'), /range too large/);
});

test('rejects zero as a port', () => {
  assert.throws(() => parsePortRange('0'), /out of range/);
});

test('rejects malformed text', () => {
  assert.throws(() => parsePortRange('abc'), /invalid port range/);
});
