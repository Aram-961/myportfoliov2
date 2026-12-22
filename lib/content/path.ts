import type { SiteContent } from './schema';

type Join<Head extends string, Tail> = Tail extends string ? `${Head}.${Tail}` : never;

type Path<T> = T extends readonly (infer Item)[]
  ? `${number}` | Join<`${number}`, Path<Item>>
  : T extends object
    ? { [K in keyof T & string]: K | Join<K, Path<T[K]>> }[keyof T & string]
    : never;

/** Where a value lives in the content, like "work.projects.0.title". Mistyped paths don't compile. */
export type ContentPath = Path<SiteContent>;

type Node = Record<string, unknown>;

export function getIn(content: SiteContent, path: string): unknown {
  return path.split('.').reduce<unknown>((node, key) => (node as Node | undefined)?.[key], content);
}

/** Returns a copy with one value replaced; everything that didn't change is shared with the original. */
export function setIn<T>(node: T, path: string, value: unknown): T {
  const [key, ...rest] = path.split('.');
  const next = rest.length ? setIn((node as Node)[key], rest.join('.'), value) : value;
  if (Array.isArray(node)) return node.map((item, i) => (i === Number(key) ? next : item)) as T;
  return { ...node, [key]: next };
}
