import { describe, expect, test } from 'bun:test';
import { imagineIntent } from './imagine-intent';
describe('Imagine greeting safety', () => {
  test('the exact reported greeting is not generation intent', () => { expect(imagineIntent('Hi how are you')).toBe('greeting'); });
  test('common greeting variants never trigger media review', () => {
    for (const value of ['Hi', 'Hey Aurora!', 'hello, how are you doing today?', 'How are you?', 'Yo whats up', "hey how’s it going"]) expect(imagineIntent(value)).toBe('greeting');
  });
  test('a visual prompt containing greeting words remains creation', () => { expect(imagineIntent('Generate an image of a hello neon sign')).toBe('creation'); });
  test('a greeting followed by an actual visual request remains creation', () => { expect(imagineIntent('Hi create a video of a rooftop performance')).toBe('creation'); });
  test('empty input cannot enter generation review', () => { expect(imagineIntent('  ')).toBe('empty'); });
});