import { existsSync, readFileSync, writeFileSync } from 'node:fs';

export function load(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : [];
}

export function save(path, items) {
  writeFileSync(path, JSON.stringify(items));
}
