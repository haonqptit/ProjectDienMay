export function clean(input?: string | null) {
  return (input ?? '').normalize('NFC').replace(/\s+/g, ' ').trim()
}

export function legacyPath(pathname: string, search = '') {
  if (/\/index\.html?$/i.test(pathname)) return pathname.replace(/index\.html?$/i, '') + search
  const wgetQuery = pathname.match(/^(.*?)@p=(\d+)\.html?$/i)
  if (wgetQuery) return wgetQuery[1] + '?p=' + wgetQuery[2]
  return pathname.replace(/\.html?$/i, '') + search
}

export function money(input: string): number | null {
  const value = clean(input)
  if (!/^(?:\d+|\d{1,3}(?:[., ]\d{3})+)\s*(?:đ|₫|vnd|vnđ)?$/i.test(value)) return null
  const amount = Number(value.replace(/\D/g, ''))
  return Number.isSafeInteger(amount) ? amount : null
}
