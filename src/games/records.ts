// Helpers for the records sheets keep scores in, keyed by player or
// category id. A missing key means "not filled in yet".

// Sets `key` to `value`, or removes it when `value` is null.
export const setKey = <A>(
  record: { readonly [k: string]: A },
  key: string,
  value: A | null
): { readonly [k: string]: A } => {
  const { [key]: _, ...rest } = record
  return value === null ? rest : { ...rest, [key]: value }
}
