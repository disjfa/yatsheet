export const setKey = <A>(
  record: { readonly [k: string]: A },
  key: string,
  value: A | null
): { readonly [k: string]: A } => {
  const { [key]: _, ...rest } = record
  return value === null ? rest : { ...rest, [key]: value }
}
