const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const DIGITS = '23456789'

function pick(chars, count) {
  let out = ''
  for (let i = 0; i < count; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]
  }
  return out
}

// Produces mock IDs like "ABX729"
export function generateRoomId() {
  return pick(LETTERS, 3) + pick(DIGITS, 3)
}
