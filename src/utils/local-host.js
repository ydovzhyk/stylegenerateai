export function isLocalHostHeader(hostHeader) {
  const raw = String(hostHeader || '')
    .trim()
    .toLowerCase()
  if (!raw) return false

  let hostname = raw
  if (raw.startsWith('[')) {
    const end = raw.indexOf(']')
    hostname = end === -1 ? raw : raw.slice(1, end)
  } else {
    hostname = raw.split(':')[0]
  }

  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1'
}
