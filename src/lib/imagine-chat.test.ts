import { describe, expect, test } from 'bun:test';
import { imagineChatRequest, responseText } from './imagine-chat';
describe('Imagine conversation contract', () => {
  test('greetings go to conversation without media tools', () => {
    const request = imagineChatRequest([], 'Hi how are you');
    expect(request.action).toBe('chat'); expect(request.stream).toBe(true);
    expect(request.messages).toEqual([{ role: 'user', content: 'Hi how are you' }]);
    expect('tools' in request).toBe(false);
  });
  test('ordinary conversation retains recent history', () => {
    expect(imagineChatRequest([{ role: 'assistant', content: 'What genre?' }], 'Afrobeats').messages).toHaveLength(2);
  });
  test('extracts actual nested Responses API text', () => {
    expect(responseText({ output: [{ content: [{ type: 'output_text', text: 'Hey! What are we making?' }] }] })).toBe('Hey! What are we making?');
  });
});