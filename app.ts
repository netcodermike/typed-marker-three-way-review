import { readFileSync } from 'node:fs';

type Marker = { line: number; label: string };
type Side = Map<string, Marker>;
type Revision = { base: Side; left: Side; right: Side };
type ChangeStatus = 'unchanged' | 'left-only' | 'right-only' | 'agreement' | 'conflict';

function record(input: unknown): Record<string, unknown> {
  if (input === null || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('Expected a JSON object.');
  }
  return input as Record<string, unknown>;
}

function readMarkers(input: unknown): Side {
  const result: Side = new Map();
  for (const [key, item] of Object.entries(record(input))) {
    const marker = record(item);
    const line = marker.line;
    const label = marker.label;
    if (!key.trim() || typeof line !== 'number' || !Number.isSafeInteger(line) || line < 1 ||
        typeof label !== 'string' || !label.trim()) {
      throw new Error('Each marker needs a nonblank key and label and a positive whole line number.');
    }
    result.set(key, { line, label });
  }
  return result;
}

function same(a: Marker | undefined, b: Marker | undefined): boolean {
  return a?.line === b?.line && a?.label === b?.label;
}

function review(input: Revision) {
  const keys = new Set([...input.base.keys(), ...input.left.keys(), ...input.right.keys()]);
  const merged = new Map<string, Marker>();
  const changes = [];
  let conflictCount = 0;
  for (const key of [...keys].sort()) {
    const base = input.base.get(key);
    const left = input.left.get(key);
    const right = input.right.get(key);
    const leftChanged = !same(base, left);
    const rightChanged = !same(base, right);
    let status: ChangeStatus;
    let selected: Marker | undefined;
    if (!leftChanged && !rightChanged) {
      status = 'unchanged';
      selected = base;
    } else if (same(left, right)) {
      status = 'agreement';
      selected = left;
    } else if (!rightChanged) {
      status = 'left-only';
      selected = left;
    } else if (!leftChanged) {
      status = 'right-only';
      selected = right;
    } else {
      status = 'conflict';
      conflictCount++;
    }
    if (selected !== undefined) merged.set(key, selected);
    changes.push({ key, status, base: base ?? null, left: left ?? null, right: right ?? null });
  }
  return { conflictCount, merged: Object.fromEntries(merged), changes };
}

try {
  const conflictsOnly = process.argv.length === 4 && process.argv[3] === '--conflicts-only';
  if (process.argv.length !== 3 && !conflictsOnly) throw new Error('Usage: node app.ts input.json [--conflicts-only]');
  const data = record(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  const report = review({
    base: readMarkers(data.base), left: readMarkers(data.left), right: readMarkers(data.right),
  });
  if (conflictsOnly) report.changes = report.changes.filter(change => change.status === 'conflict');
  console.log(JSON.stringify(report));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 2;
}
