import net from 'node:net';

export interface ScanResult {
  port: number;
  open: boolean;
  error?: string;
}

export interface ScanOptions {
  concurrency: number;
  timeoutMs: number;
  onResult?: (result: ScanResult) => void;
}

export function scanPort(host: string, port: number, timeoutMs: number): Promise<ScanResult> {
  return new Promise((resolve) => {
    let settled = false;
    const socket = net.createConnection({ host, port });
    const finish = (result: ScanResult): void => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(timeoutMs);
    socket.once('connect', () => finish({ port, open: true }));
    socket.once('timeout', () => finish({ port, open: false, error: 'timeout' }));
    socket.once('error', (error: Error) => finish({ port, open: false, error: error.message }));
  });
}

export function openPorts(results: ScanResult[]): number[] {
  return results.filter((result) => result.open).map((result) => result.port);
}

export async function scanRange(host: string, ports: number[], options: ScanOptions): Promise<ScanResult[]> {
  if (!Number.isInteger(options.concurrency) || options.concurrency < 1) {
    throw new Error('concurrency must be a positive integer');
  }
  if (!Number.isInteger(options.timeoutMs) || options.timeoutMs < 1) {
    throw new Error('timeout must be a positive integer');
  }
  const results: ScanResult[] = new Array(ports.length);
  let nextIndex = 0;
  const workerCount = Math.min(options.concurrency, ports.length);
  const workers: Promise<void>[] = [];
  for (let worker = 0; worker < workerCount; worker += 1) {
    workers.push((async () => {
      while (true) {
        const index = nextIndex;
        nextIndex += 1;
        if (index >= ports.length) return;
        const result = await scanPort(host, ports[index], options.timeoutMs);
        results[index] = result;
        options.onResult?.(result);
      }
    })());
  }
  await Promise.all(workers);
  return results;
}
