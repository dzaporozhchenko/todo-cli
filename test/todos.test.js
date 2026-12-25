import assert from 'node:assert/strict';
import { test } from 'node:test';
import { add } from '../src/todos.js';

test('gives a new item the next id', () => {
  assert.deepEqual(add([{ id: 4, title: 'a' }], 'b').at(-1), { id: 5, title: 'b' });
});
