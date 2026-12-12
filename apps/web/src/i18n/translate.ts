import type { MessageKey, MessageParams, Messages } from './types.ts';

/** Resolves a key in a dictionary and fills `{placeholder}` values. */
export function translate(messages: Messages, key: MessageKey, params?: MessageParams): string {
  let node: unknown = messages;
  for (const segment of key.split('.')) {
    node = (node as Record<string, unknown>)[segment];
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
