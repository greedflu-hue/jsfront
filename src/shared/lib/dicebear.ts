// DiceBear's HTTP API renders a deterministic avatar per seed — no package,
// no storage: the same seed always draws the same character.
// https://www.dicebear.com/how-to-use/http-api/
const STYLE = "notionists"

/**
 * Short, stable, non-reversible seed from any string (e.g. an email), so
 * the user's address isn't sent to a third-party API in the URL.
 */
function hashSeed(value: string): string {
  let h = 2166136261
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

export function dicebearAvatarUrl(identity: string): string {
  return `https://api.dicebear.com/9.x/${STYLE}/svg?seed=${hashSeed(identity.trim().toLowerCase())}`
}
