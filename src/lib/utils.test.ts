import { expect, test } from 'vitest';
import { cn } from './utils';

test('later Tailwind class wins a conflict', () => {
	expect(cn('px-4 py-2', 'px-8')).toBe('py-2 px-8');
	expect(cn('text-sm text-muted', 'text-fg')).toBe('text-sm text-fg');
});

test('custom spacing token merges with the scale', () => {
	expect(cn('px-pad', 'px-4')).toBe('px-4');
});

test('drops falsy values', () => {
	expect(cn('a', false, undefined, null, 'b')).toBe('a b');
});
