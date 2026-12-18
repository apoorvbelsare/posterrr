export type Person = { handle: string; displayName: string }
export type Profile = Person & { bio: string }
export type Post = Person & {
  id: number; text: string; parentId: number | null; created: number
  illustration: string | null; ups: number; downs: number; vote: number
  replies: number; bookmarked: boolean
}
export type Feed = { items: Post[]; more: boolean }
export type Discovery = { topics: { tag: string; count: number }[]; people: Person[] }

export async function api<T = void>(path: string, method = 'GET', body?: object): Promise<T> {
  const response = await fetch(`/api/${path}`, {
    method, headers: { 'Content-Type': 'application/json', 'X-Posterrr': '1' },
    body: JSON.stringify(body)
  })
  if (response.status === 401) throw new Error('Please sign in again.')
  if (response.status === 204) return null as T
  if (!response.ok) {
    const reason = response.headers.get('content-type')?.includes('application/json') && await response.json()
    throw new Error(typeof reason === 'string' ? reason : `Request failed (${response.status}). Please retry.`)
  }
  return response.json()
}

export const profileUrl = (handle: string) => `#profile/${encodeURIComponent(handle)}`
export const searchUrl = (term: string) => `#explore/${encodeURIComponent(term)}`
