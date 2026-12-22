export async function importSecret(value) {
  const clean = value.toUpperCase().replace(/[\s-]/g, '')
  const raw = clean.replace(/=+$/, '')
  const invalid = () => { throw Error('Проверьте ключ. Скопируйте его целиком, нужны латинские буквы A–Z и цифры 2–7.') }
  if (!clean) throw Error('Сначала вставьте секретный ключ 2FA.')
  if (!/^[A-Z2-7]{8,}$/.test(raw) || [1,3,6].includes(raw.length % 8) ||
      (clean !== raw && clean.length !== Math.ceil(raw.length / 8)*8)) invalid()
  let buffer = 0, bits = 0, offset = 0
  const bytes = new Uint8Array(Math.floor(raw.length * 5 / 8))
  for (const char of raw) {
    buffer = (buffer << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(char)
    bits += 5
    if (bits >= 8) {
      bits -= 8
      bytes[offset++] = buffer >>> bits
    }
  }
  if (buffer & ((1 << bits)-1)) invalid()
  if (!crypto.subtle) throw Error('Откройте сайт через HTTPS в современном браузере.')
  try {
    return await crypto.subtle.importKey('raw', bytes, {name:'HMAC', hash:'SHA-1'}, false, ['sign'])
  } finally { bytes.fill(0) }
}

export async function code(key, step, digits = 6) {
  const counter = new DataView(new ArrayBuffer(8))
  counter.setBigUint64(0, BigInt(step))
  const mac = new DataView(await crypto.subtle.sign('HMAC', key, counter))
  const number = mac.getUint32(mac.getUint8(19) & 15) & 0x7fffffff
  return String(number % 10 ** digits).padStart(digits, '0')
}
