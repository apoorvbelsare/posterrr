import { useEffect, useRef, useState, type ReactNode } from 'react'
import { UserRound, X } from 'lucide-react'
import { api, type Person, type Profile } from './api'

export function Avatar({ person }: { person: Person | null }) {
  if (!person) return <span className="avatar guest"><UserRound size={24} /></span>
  const initials = person.displayName.split(/\s+/).slice(0, 2).map(part => [...part][0]).join('')
  const hue = [...person.handle].reduce((n, c) => n * 7 % 360 + c.charCodeAt(0), 0) % 360
  return <span className="avatar" aria-hidden style={{ background: `hsl(${hue} 80% 88%)`, color: `hsl(${hue} 62% 28%)` }}>{initials}</span>
}

export function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} onCancel={close} aria-label={title}>
    <header><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X /></button></header>
    {children}
  </dialog>
}

export function Account({ edit, done, close }: {
  edit: Profile | null; done: (user: Profile) => void; close: () => void
}) {
  const [register, setRegister] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const title = edit ? 'Edit profile' : register ? 'Create account' : 'Sign in'
  return <Modal title={title} close={close}>
    <form className="fields" onSubmit={async e => {
      e.preventDefault()
      setPending(true)
      const fields = Object.fromEntries(new FormData(e.currentTarget))
      try {
        done(await api<Profile>(edit ? 'me' : register ? 'register' : 'login', edit ? 'PUT' : 'POST', fields))
      } catch (err) { setError((err as Error).message) }
      finally { setPending(false) }
    }}>
      {edit ? <>
        <label>Display name<input name="displayName" required maxLength={40} defaultValue={edit.displayName} /></label>
        <label>Bio<textarea name="bio" maxLength={160} defaultValue={edit.bio} /></label>
      </> : <>
        <label>Handle<input name="handle" autoComplete="username" placeholder="yourname" required maxLength={20} /></label>
        <label>Password<input name="password" type="password" required maxLength={128}
          autoComplete={register ? 'new-password' : 'current-password'} /></label>
        {register && <small>Use at least 6 characters with uppercase, lowercase, a number and a symbol.</small>}
      </>}
      {error && <div role="alert">{error}</div>}
      <button disabled={pending} className="primary">{edit ? 'Save changes' : title}</button>
      {!edit && <button type="button" className="link" onClick={() => { setRegister(!register); setError('') }}>
        {register ? 'Already registered? Sign in' : 'New to Posterrr? Create account'}
      </button>}
    </form>
  </Modal>
}
