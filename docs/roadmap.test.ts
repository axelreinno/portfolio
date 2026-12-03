// Makes the roadmap's rules mechanical: an agent can't mark work done without evidence.
import { expect, test } from 'vitest';
import roadmap from './roadmap.json';

const { items, statuses } = roadmap;

test('every item has a known status and a unique id', () => {
	for (const item of items) expect(statuses, item.id).toContain(item.status);
	expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
});

test('single_active: at most one item in progress', () => {
	expect(items.filter((i) => i.status === 'in_progress').map((i) => i.id).length).toBeLessThanOrEqual(1);
});

test('evidence_before_passing: passing items carry evidence', () => {
	const unproven = items.filter((i) => i.status === 'passing' && !i.evidence.some((e) => e.trim()));
	expect(unproven.map((i) => i.id)).toEqual([]);
});
