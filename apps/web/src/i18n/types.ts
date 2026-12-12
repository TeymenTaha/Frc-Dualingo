import type { en } from './locales/en.ts';

type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

/** Shape every locale dictionary must implement. */
export type Messages = Widen<typeof en>;

type KeyPaths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : KeyPaths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Dot-separated key of a translatable UI string, e.g. `nav.learn`. */
export type MessageKey = KeyPaths<Messages>;

export type MessageParams = Readonly<Record<string, string | number>>;
