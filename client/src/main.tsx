import { useEffect, useState, Fragment } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, Bookmark, ChevronRight, Compass, House, LogOut, PenLine, Search, TrendingUp, UserRound, UsersRound } from 'lucide-react'
import '@fontsource-variable/manrope'
import './style.css'
import { api, profileUrl, searchUrl, type Discovery, type Feed, type Profile } from './api'
import { Account, Avatar, Modal } from './Account'
import { Composer, PostCard } from './Timeline'

function SearchBox({ query }: { query: string }) {
  return <form className="search row" role="search" onSubmit={e => {
    e.preventDefault()
    location.hash = searchUrl(String(new FormData(e.currentTarget).get('search')).trim())
  }}>
    <Search /><input name="search" key={query} type="search" aria-label="Search Posterrr"
      placeholder="Search Posterrr" defaultValue={query} maxLength={100} />
  </form>
}

function Discover({ data }: { data: Discovery }) {
  return <>
    {!!data.topics.length && <section className="panel">
      <h2><TrendingUp /> Trending topics</h2>
      {data.topics.map(({ tag, count }) => <a className="row item" href={searchUrl(tag)} key={tag}>
        <strong>{tag}</strong><span className="spacer" /><small>{count} post{count !== 1 && 's'}</small>
      </a>)}
    </section>}
    {!!data.people.length && <section className="panel">
      <h2><UsersRound /> Active voices</h2>
      {data.people.map(person => <a className="row item" href={profileUrl(person.handle)} key={person.handle}>
        <Avatar person={person} /><div className="body"><strong>{person.displayName}</strong><small>@{person.handle}</small></div><ChevronRight />
      </a>)}
    </section>}
  </>
}

function App() {
  const [route, setRoute] = useState(location.hash)
  const [me, setMe] = useState<Profile | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [modal, setModal] = useState<'login' | 'edit' | 'post' | null>(null)
  const [feed, setFeed] = useState<Feed | null>(null)
  const [discovery, setDiscovery] = useState<Discovery>({ people: [], topics: [] })
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const [limit, setLimit] = useState(20)
  const refresh = () => setRevision(n => n + 1)
  const signIn = () => setModal('login')
  const [page, arg = ''] = route.slice(1).split('/')
  const query = page === 'explore' ? new URLSearchParams(`q=${arg}`).get('q') ?? '' : ''
  const thread = page === 'thread' ? Number(arg) : undefined
  const home = !page || page === 'home'
  const saved = page === 'bookmarks'
  const title = saved ? 'Bookmarks' : page === 'explore' ? 'Explore' : page === 'profile' ? 'Profile' : thread ? 'Post' : 'Home'
  const filter = saved ? 'saved=true' : page === 'profile' ? `author=${arg}` : thread ? `thread=${thread}`
    : query ? `q=${encodeURIComponent(query)}` : arg === 'top' || page === 'explore' ? 'top=true' : ''

  useEffect(() => {
    const navigate = () => {
      setRoute(location.hash); setFeed(null); setProfile(null); setLimit(20); setModal(null)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    api<Profile | null>('me').then(setMe).catch(err => setError(err.message))
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    let current = true
    setError('')
    async function load() {
      const result: Feed = { items: [], more: false }
      if (!saved || me) {
        do {
          const batch = await api<Feed>(`posts?${filter}&offset=${result.items.length}`)
          if (!current) return
          result.items.push(...batch.items)
          result.more = batch.more
        } while (result.more && result.items.length < limit)
      }
      if (current) setFeed(result)
    }
    const fail = (err: Error) => { if (current) setError(err.message) }
    load().catch(fail)
    api<Discovery>('discover').then(data => { if (current) setDiscovery(data) }).catch(fail)
    if (page === 'profile')
      api<Profile>(`profiles/${arg}`).then(data => { if (current) setProfile(data) }).catch(fail)
    return () => { current = false }
  }, [route, filter, me, revision, limit])

  const props = { me, signIn }
  async function signOut() {
    try { await api('logout', 'POST'); setMe(null); setFeed(null); location.hash = '#home' }
    catch (err) { setError((err as Error).message) }
  }
  function published() {
    setModal(null)
    if (!home || arg === 'top') location.hash = '#home'
    else { window.scrollTo(0, 0); refresh() }
  }
  return <div className="layout">
    <aside className="rail">
      <a className="brand row" href="#home"><img src="/mark.svg" alt="" />posterrr</a>
      <nav>
        <a href="#home" aria-current={home}><House />Home</a>
        <a href="#explore" aria-current={page === 'explore'}><Compass />Explore</a>
        <a href="#bookmarks" aria-current={saved}><Bookmark />Bookmarks</a>
        {me ? <a href={profileUrl(me.handle)} aria-current={page === 'profile' && me.handle === arg}><UserRound />Profile</a>
          : <button onClick={signIn}><UserRound />Profile</button>}
        <button className="primary" aria-label="New post" onClick={() => setModal(me ? 'post' : 'login')}><PenLine /><span>New post</span></button>
      </nav>
      {me ? <div className="row identity">
        <Avatar person={me} /><a className="body" href={profileUrl(me.handle)}><strong>{me.displayName}</strong><small>@{me.handle}</small></a>
        <button className="icon" aria-label="Sign out" onClick={signOut}><LogOut /></button>
      </div> : <button className="outline" onClick={signIn}>Sign in</button>}
    </aside>
    <main>
      <header>
        <div className="row">
          {thread && <a className="icon" aria-label="Back to home" href="#home"><ArrowLeft /></a>}
          <h1>{title}</h1>
        </div>
        {home && <div className="row sort">
          <a href="#home" aria-current={arg !== 'top'}>Latest</a>
          <a href="#home/top" aria-current={arg === 'top'}>Top</a>
        </div>}
        {me ? <button className="icon mobile" aria-label="Sign out" onClick={signOut}><LogOut /></button>
          : <button className="link mobile" onClick={signIn}>Sign in</button>}
      </header>
      {home && <Composer {...props} published={published} />}
      {page === 'explore' && <>
        <div className="compact"><SearchBox query={query} />{!query && <Discover data={discovery} />}</div>
        <h2>{query ? `Results for "${query}"` : 'Top posts'}</h2>
      </>}
      {profile && <section className="panel">
        <div className="row"><Avatar person={profile} /><div className="body"><strong>{profile.displayName}</strong><small>@{profile.handle}</small></div>
          {me?.handle === profile.handle && <button className="outline" onClick={() => setModal('edit')}>Edit profile</button>}
        </div>
        {profile.bio && <p>{profile.bio}</p>}
      </section>}
      {error && <div role="alert">{error} <button className="link" onClick={refresh}>Retry</button></div>}
      {!feed && !error && <small>Loading posts...</small>}
      {feed?.items.map((post, i) => <Fragment key={post.id}>
        <PostCard post={post} {...props} refresh={refresh} />
        {thread && i === 0 && <Composer {...props} parent={thread} published={() => { setLimit(Math.max(limit, post.replies + 2)); refresh() }} />}
      </Fragment>)}
      {feed?.more && <button className="outline" onClick={() => setLimit(n => n + 20)}>Show more</button>}
      {feed && !feed.items.length && !error && <section className="panel empty">
        {saved && !me ? <button className="link" onClick={signIn}>Sign in to see your bookmarks</button>
          : saved ? 'Bookmark a post to find it here.' : home ? 'No posts yet. Start the conversation!' : 'No posts found.'}
      </section>}
    </main>
    <aside className="right">
      <SearchBox query={query} />
      <Discover data={discovery} />
    </aside>
    {modal === 'post' && <Modal title="New post" close={() => setModal(null)}><Composer {...props} published={published} /></Modal>}
    {(modal === 'login' || modal === 'edit') && <Account edit={modal === 'edit' ? me : null}
      done={user => { setMe(user); setModal(null) }} close={() => setModal(null)} />}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
