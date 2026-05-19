const MAX_PORT = 65535;
const MAX_RANGE_SIZE = 4096;

export interface PortRange {
  start: number;
  end: number;
}

function parsePort(value: string): number {
  if (!/^\d+$/.test(value)) throw new Error(`invalid port: ${value}`);
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) throw new Error(`port out of range: ${value}`);
  return port;
}

export function parsePortRange(input: string): PortRange {
  const text = input.trim();
  const match = /^(\d+)(?:-(\d+))?$/.exec(text);
  if (match === null) throw new Error(`invalid port range: ${input}`);
  const start = parsePort(match[1]);
  const end = match[2] === undefined ? start : parsePort(match[2]);
  if (start > end) throw new Error(`range start must be <= end: ${input}`);
  if (end - start + 1 > MAX_RANGE_SIZE) throw new Error(`range too large: max ${MAX_RANGE_SIZE} ports`);
  return { start, end };
}

export function expandPortRange(range: PortRange): number[] {
  const ports: number[] = [];
  for (let port = range.start; port <= range.end; port += 1) ports.push(port);
  return ports;
}

export function formatPortRange(range: PortRange): string {
  return range.start === range.end ? String(range.start) : `${range.start}-${range.end}`;
}
