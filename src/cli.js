#!/usr/bin/env node
import { load, save } from './store.js';
import { add } from './todos.js';

const path = process.env.TODO_FILE ?? 'todos.json';
const [command, ...args] = process.argv.slice(2);

if (command === 'add' && args.length > 0) {
  save(path, add(load(path), args.join(' ')));
} else if (command === 'list') {
  for (const { id, title } of load(path)) console.log(`${id}. ${title}`);
} else {
  console.error('Usage: todo add <title> | todo list');
  process.exitCode = 1;
}
