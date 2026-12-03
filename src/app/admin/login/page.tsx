'use client'
import '../../../styles/modern.css'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminLogin() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      })
      if (res.ok) router.push('/admin')
      else setError((await res.json()).error || 'Login failed')
    } finally { setLoading(false) }
  }

  return (
    <main className="page page-login container-like">
      <div className="card" style={{maxWidth:420, margin:'0 auto'}}>
        <h2 style={{fontSize:'20px',fontWeight:700}}>Admin Login</h2>
        <form onSubmit={onSubmit}>
          <div className="form-row">
            <label>Username</label>
            <input className="input" value={username} onChange={e=>setUsername(e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Password</label>
            <input className="input" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
          </div>
          {error && <p style={{color:'#b91c1c',fontSize:'12px'}}>{error}</p>}
          <button disabled={loading} className="btn btn-primary" style={{width:'100%'}}>{loading ? 'Signing in…' : 'Sign in'}</button>
        </form>
      </div>
    </main>
  )
}
