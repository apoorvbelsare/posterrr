import { useRef, useState } from 'react'
import { ArrowBigDown, ArrowBigUp, Bookmark, Hash, Link2, MessageCircle, Smile } from 'lucide-react'
import { Avatar } from './Account'
import { api, profileUrl, searchUrl, type Post, type Profile } from './api'

export function Composer({ me, signIn, parent, published }: {
  me: Profile | null; signIn: () => void; parent?: number; published: () => void
}) {
  const input = useRef<HTMLTextAreaElement>(null)
  const [text, setText] = useState('')
  const [emojis, setEmojis] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  function insert(value: string) {
    const field = input.current!
    const next = text.slice(0, field.selectionStart) + value + text.slice(field.selectionEnd)
    const caret = field.selectionStart + value.length
    if (next.length <= 280) {
      setText(next)
      requestAnimationFrame(() => field.setSelectionRange(caret, caret))
    }
    setEmojis(false)
    field.focus()
  }
  return <form className="panel compose" onSubmit={async e => {
    e.preventDefault()
    if (!me) return signIn()
    setPending(true)
    try {
      await api('posts', 'POST', { text, parentId: parent })
      setText(''); setError(''); setEmojis(false); published()
    } catch (err) { setError((err as Error).message) }
    finally { setPending(false) }
  }}>
    <Avatar person={me} />
    <div className="body">
      <textarea aria-label={parent ? 'Write a reply' : 'Write a post'} ref={input} rows={2}
        placeholder={parent ? 'Write a reply...' : "What's on your mind?"} maxLength={280}
        value={text} onChange={e => setText(e.target.value)} disabled={pending} />
      {emojis && <div className="emoji">{['😊','😂','❤️','👏','🔥','✨','🙌','💡'].map(item =>
        <button type="button" key={item} onClick={() => insert(item)}>{item}</button>)}</div>}
      <div className="row tools">
        <button type="button" aria-label="Add emoji" className="icon" aria-expanded={emojis} onClick={() => setEmojis(!emojis)}><Smile /></button>
        <button type="button" aria-label="Add hashtag" className="icon" onClick={() => insert('#')}><Hash /></button>
        <span className="spacer" /><small>{text.length} / 280</small>
        <button className="primary" disabled={!text.trim() || pending}>{parent ? 'Reply' : 'Post'}</button>
      </div>
      {error && <div role="alert">{error}</div>}
    </div>
  </form>
}

function elapsed(timestamp: number) {
  const minutes = Math.floor((Date.now() - timestamp) / 60000)
  if (minutes < 1) return 'now'
  if (minutes < 60) return `${minutes}m`
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export function PostCard({ post, me, signIn, refresh }: {
  post: Post; me: Profile | null; signIn: () => void; refresh: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const thread = `#thread/${post.id}`
  const profile = profileUrl(post.handle)
  async function update(action: string, data: object) {
    if (!me) return signIn()
    setBusy(true)
    try {
      await api(`posts/${post.id}/${action}`, 'PUT', data)
      refresh()
    } catch (err) { setNotice((err as Error).message) }
    finally { setBusy(false) }
  }
  const vote = (value: number) => update('vote', { value: post.vote === value ? 0 : value })
  return <article className="panel">
    <a href={profile} aria-label={`View @${post.handle}`}><Avatar person={post} /></a>
    <div className="body">
      <div className="row byline">
        <a href={profile}><strong>{post.displayName}</strong></a>
        <a href={profile}>@{post.handle}</a><span>&middot;</span>
        <a href={thread}><time title={new Date(post.created).toLocaleString()}>{elapsed(post.created)}</time></a>
      </div>
      {post.parentId && <a className="link small" href={`#thread/${post.parentId}`}>View parent post</a>}
      <p>{post.text.split(/(#[a-zA-Z0-9_]+)/g).map((part, i) =>
        i % 2 ? <a key={i} className="link" href={searchUrl(part)}>{part}</a> : part)}</p>
      {post.illustration && <a href={thread}><img className="art" src={post.illustration} alt="A lighthouse and pine-covered cliffs by the sea at sunset" /></a>}
      <div className="row actions">
        <div className="row votes">
          <button disabled={busy} className="up" title="Upvote" aria-label="Upvote" aria-pressed={post.vote === 1} onClick={() => vote(1)}>
            <ArrowBigUp /> {post.ups}
          </button>
          <button disabled={busy} className="down" title="Downvote" aria-label="Downvote" aria-pressed={post.vote === -1} onClick={() => vote(-1)}>
            <ArrowBigDown /> {post.downs}
          </button>
        </div>
        <a href={thread} aria-label="Open replies"><MessageCircle />{post.replies}</a>
        <span className="spacer" />
        <button title="Bookmark" aria-label="Bookmark" disabled={busy} aria-pressed={post.bookmarked}
          onClick={() => update('bookmark', { saved: !post.bookmarked })}><Bookmark /></button>
        <button title="Copy link" aria-label="Copy link" onClick={async () => {
          try {
            await navigator.clipboard.writeText(new URL(thread, location.href).href)
            setNotice('Link copied')
            setTimeout(() => setNotice(''), 1800)
          } catch { setNotice('Could not copy. Open the post to get its link.') }
        }}><Link2 /></button>
      </div>
      {notice && <small role="status">{notice}</small>}
    </div>
  </article>
}
