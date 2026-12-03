import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teach tailwind-merge our custom spacing token, so `px-pad` and `px-4` count as the same group.
const twMerge = extendTailwindMerge({ extend: { theme: { spacing: ['pad'] } } });

/** Join classes conditionally; on conflicts the later Tailwind class wins (`cn('px-4', 'px-8')` → `px-8`). */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
