import type { MessageKey, MessageParams, Messages } from './types.ts';

/**
 * Resolves a key in a dictionary and fills `{placeholder}` values.
 * When `params.count` is 1 and a sibling `<key>_one` exists, that singular form is used.
 */
export function translate(messages: Messages, key: MessageKey, params?: MessageParams): string {
  let node: unknown = messages;
  let parent: unknown = messages;
  const segments = key.split('.');
  for (const segment of segments) {
    parent = node;
    node = (node as Record<string, unknown>)[segment];
  }
  if (params?.['count'] === 1) {
    const singular = (parent as Record<string, unknown>)[`${segments.at(-1) ?? ''}_one`];
    if (typeof singular === 'string') node = singular;
  }
  if (typeof node !== 'string') {
    // Unreachable with a well-typed key; kept as a guard for runtime-built keys.
    return key;
  }
  if (!params) return node;
  return node.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : match,
  );
}
