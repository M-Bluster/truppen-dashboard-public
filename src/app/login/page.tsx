'use client'
import '../../styles/modern.css'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function PlayerLogin() {
  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const [error, setError] = useState('')
  const router = useRouter()

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const res = await fetch('/api/player/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, key })
    })
    if (res.ok) router.push('/player')
    else setError((await res.json()).error || 'Login failed')
  }

  return (
    <main className="page page-login container-like">
      <div className="card" style={{maxWidth:420, margin:'0 auto'}}>
        <h2 style={{fontSize:'20px',fontWeight:700}}>Player Login</h2>
        <form onSubmit={onSubmit}>
          <div className="form-row">
            <label>Player name</label>
            <input className="input" value={name} onChange={e=>setName(e.target.value)} required />
          </div>
          <div className="form-row">
            <label>Access key</label>
            <input className="input" type="password" value={key} onChange={e=>setKey(e.target.value)} required />
          </div>
          {error && <p style={{color:'#b91c1c',fontSize:'12px'}}>{error}</p>}
          <button className="btn btn-primary" style={{width:'100%'}}>Sign in</button>
        </form>
      </div>
    </main>
  )
}
