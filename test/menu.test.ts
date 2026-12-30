import { expect, it, vi } from 'vitest';
import { guide } from '../src/shared/guide';

vi.mock('electron', () => ({ Menu: {}, WebContentsView: class {}, BrowserWindow: class {}, shell: {}, app: {} }));
const { placeMenu } = await import('../src/main/menuLayer');

it('a menu stays inside the window and has its shadow around the point', () => {
  const room = { width: 800, height: 600 };
  expect(placeMenu({ x: 100, y: 40 }, { width: 200.4, height: 300 }, room)).toEqual({ x: 88, y: 28, width: 201, height: 300 });
  expect(placeMenu({ x: 790, y: 590 }, { width: 200, height: 300 }, room)).toEqual({ x: 600, y: 300, width: 200, height: 300 });
  expect(placeMenu({ x: 0, y: 0 }, { width: 200, height: 900 }, room)).toEqual({ x: 0, y: 0, width: 200, height: 600 });
});

it('every topic of the guide has the same steps in both languages', () => {
  for (const { id, steps } of guide) {
    expect(steps.tr.length, id).toBe(steps.en.length);
    for (const step of [...steps.tr, ...steps.en]) expect(step.split('**').length % 2, step).toBe(1);
  }
});
