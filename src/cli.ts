import { pathToFileURL } from 'node:url';
import { expandPortRange, parsePortRange } from './ports.ts';
import { openPorts, scanRange } from './scan.ts';

export interface CliOptions {
  host: string;
  ports: string;
  concurrency: number;
  timeoutMs: number;
  json: boolean;
}

function readValue(argv: string[], index: number, flag: string): string {
  const value = argv[index];
  if (value === undefined || value.startsWith('--')) throw new Error(`${flag} needs a value`);
  return value;
}

function parseInteger(value: string, flag: string): number {
  if (!/^\d+$/.test(value)) throw new Error(`${flag} must be an integer`);
  return Number(value);
}

export function parseCliArgs(argv: string[]): CliOptions {
  let host = '';
  let ports = '';
  let concurrency = 32;
  let timeoutMs = 300;
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--ports') {
      ports = readValue(argv, index + 1, '--ports');
      index += 1;
    } else if (arg === '--concurrency') {
      concurrency = parseInteger(readValue(argv, index + 1, '--concurrency'), '--concurrency');
      index += 1;
    } else if (arg === '--timeout') {
      timeoutMs = parseInteger(readValue(argv, index + 1, '--timeout'), '--timeout');
      index += 1;
    } else if (arg === '--json') {
      json = true;
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown flag: ${arg}`);
    } else if (host === '') {
      host = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  if (host === '') throw new Error('host is required');
  if (ports === '') throw new Error('--ports is required');
  if (concurrency < 1 || concurrency > 256) throw new Error('--concurrency must be between 1 and 256');
  if (timeoutMs < 10 || timeoutMs > 10000) throw new Error('--timeout must be between 10 and 10000');
  return { host, ports, concurrency, timeoutMs, json };
}

export async function main(argv: string[] = process.argv.slice(2)): Promise<number> {
  try {
    const options = parseCliArgs(argv);
    const range = parsePortRange(options.ports);
    const ports = expandPortRange(range);
    const results = await scanRange(options.host, ports, {
      concurrency: options.concurrency,
      timeoutMs: options.timeoutMs,
      onResult: options.json ? undefined : (result) => {
        if (result.open) console.log(`open ${result.port}`);
      },
    });
    if (options.json) {
      console.log(JSON.stringify(openPorts(results)));
    } else {
      const openCount = results.filter((result) => result.open).length;
      console.log(`done: ${openCount} open of ${ports.length}`);
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    return 2;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then((code) => {
    process.exitCode = code;
  });
}
