export function add(items, title) {
  const id = Math.max(0, ...items.map((item) => item.id)) + 1;
  return [...items, { id, title }];
}
