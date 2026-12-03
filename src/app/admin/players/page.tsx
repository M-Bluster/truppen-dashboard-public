'use client'
import { iconPaths } from '@/lib/icons'
import { TRIBE_UNITS } from '@/lib/tribes'
import '../../../styles/modern.css'
import useSWR from 'swr'
import { useState } from 'react'
import LogoutButton from '@/components/LogoutButton'
import AdminNav from '@/components/AdminNav'
const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function ManagePlayers() {
  const { data: playersData, mutate: mutatePlayers } = useSWR('/api/admin/players', fetcher)
  const { data: villagesData, mutate: mutateVillages } = useSWR('/api/admin/villages', fetcher)
  const [name, setName] = useState('')
  const [tribe, setTribe] = useState<'ROMANS' | 'TEUTONS' | 'GAULS' | null>(null)
  const [created, setCreated] = useState<{name:string,key:string}|null>(null)
  const [regeneratedKeys, setRegeneratedKeys] = useState<Record<string, string>>({})
  const [showAddForm, setShowAddForm] = useState(false)
  const [editingVillage, setEditingVillage] = useState<{village: any, troops: Record<string, number>} | null>(null)
  const [bulkText, setBulkText] = useState('')
  const [showVillageForm, setShowVillageForm] = useState<string | null>(null)
  const [newVillage, setNewVillage] = useState({ name: 'Main', x: '', y: '' })

  const players = playersData?.players || []
  const villages = villagesData?.villages || []

  async function createPlayer(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/admin/players', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, tribe })
    })
    const json = await res.json()
    if (res.ok) { 
      setCreated({ name: json.player.name, key: json.key }); 
      setName(''); 
      setTribe(null);
      setShowAddForm(false);
      mutatePlayers() 
    }
    else alert(json.error || 'Failed')
  }

  async function deletePlayer(playerId: string, playerName: string) {
    if (!confirm(`Are you sure you want to delete player "${playerName}"? This action cannot be undone.`)) return
    const res = await fetch(`/api/admin/players/${playerId}`, { method: 'DELETE' })
    if (res.ok) {
      mutatePlayers()
      mutateVillages()
    } else alert('Failed to delete')
  }

  async function regenerateKey(playerId: string, playerName: string) {
    if (!confirm(`Are you sure you want to regenerate the key for "${playerName}"? The old key will no longer work.`)) return
    const res = await fetch('/api/admin/players', {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId })
    })
    const json = await res.json()
    if (res.ok) {
      setRegeneratedKeys(prev => ({ ...prev, [playerId]: json.key }))
      mutatePlayers()
    } else alert('Failed to regenerate key')
  }

  async function createVillage(playerId: string) {
    if (!newVillage.x || !newVillage.y) {
      alert('Please enter coordinates')
      return
    }
    
    const res = await fetch('/api/admin/villages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId,
        name: newVillage.name,
        x: parseInt(newVillage.x),
        y: parseInt(newVillage.y),
        troops: {}
      })
    })
    
    if (res.ok) {
      setNewVillage({ name: 'Main', x: '', y: '' })
      setShowVillageForm(null)
      mutateVillages()
    } else {
      alert('Failed to create village')
    }
  }

  async function deleteVillage(villageId: string) {
    if (!confirm('Delete this village?')) return
    
    const res = await fetch(`/api/admin/villages/${villageId}`, {
      method: 'DELETE'
    })
    
    if (res.ok) {
      mutateVillages()
    } else {
      alert('Failed to delete village')
    }
  }

  function startEditingVillage(village: any) {
    setEditingVillage({
      village,
      troops: { ...village.troops }
    })
  }

  function cancelEditingVillage() {
    setEditingVillage(null)
    setBulkText('')
  }

  function updateTroop(unit: string, value: number) {
    if (!editingVillage) return
    setEditingVillage({
      ...editingVillage,
      troops: {
        ...editingVillage.troops,
        [unit]: Math.max(0, Math.floor(value))
      }
    })
  }

  function applyBulkPaste() {
    if (!editingVillage) return
    const numbers = (bulkText.match(/\d+/g) || []).map(n => Math.max(0, Math.floor(Number(n))))
    if (numbers.length === 0) return
    const target = TRIBE_UNITS[editingVillage.village.player.tribe as keyof typeof TRIBE_UNITS]
    if (!target) return
    const next: Record<string, number> = { ...editingVillage.troops }
    const limit = Math.min(numbers.length, target.length)
    for (let i = 0; i < limit; i++) {
      next[target[i]] = numbers[i] || 0
    }
    setEditingVillage({ ...editingVillage, troops: next })
  }

  async function confirmVillageUpdate() {
    if (!editingVillage) return
    
    const res = await fetch(`/api/admin/villages/${editingVillage.village.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ troops: editingVillage.troops })
    })
    
    if (res.ok) {
      setEditingVillage(null)
      setBulkText('')
      mutateVillages()
    } else {
      alert('Failed to update troops')
    }
  }

  return (
    <main className="page page-admin-players container-like">
      <div style={{position: 'relative', marginBottom: '24px'}}>
        <h2 style={{fontSize:'20px',fontWeight:700}}>Manage Players</h2>
        <div style={{position: 'absolute', top: 0, right: 0}}>
          <LogoutButton target="admin" />
        </div>
      </div>

      <AdminNav />

      {!showAddForm ? (
        <div style={{marginBottom: '20px'}}>
          <button 
            className="btn btn-primary" 
            onClick={() => setShowAddForm(true)}
            style={{padding: '12px 20px', fontSize: '16px'}}
          >
            ➕ Add New Player
          </button>
        </div>
      ) : (
        <form onSubmit={createPlayer} className="card toolbar" style={{marginBottom: '20px'}}>
          <input 
            className="input" 
            style={{flex:1}} 
            placeholder="Player name" 
            value={name} 
            onChange={e=>setName(e.target.value)}
            autoFocus
          />
          <select
            value={tribe || ''}
            onChange={(e) => setTribe(e.target.value as 'ROMANS' | 'TEUTONS' | 'GAULS' | null || null)}
            style={{
              padding: '8px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              backgroundColor: '#fff',
              minWidth: '120px'
            }}
          >
            <option value="">No Tribe</option>
            <option value="ROMANS">Romans</option>
            <option value="TEUTONS">Teutons</option>
            <option value="GAULS">Gauls</option>
          </select>
          <button className="btn btn-primary">Generate key</button>
          <button 
            type="button" 
            className="btn btn-secondary" 
            onClick={() => {
              setShowAddForm(false)
              setName('')
              setTribe(null)
            }}
          >
            Cancel
          </button>
        </form>
      )}

      {created && (
        <div className="card" style={{background:'rgba(254,243,199,0.6)', borderColor:'rgba(245,158,11,0.6)'}}>
          <div style={{fontWeight:600}}>Share this with the player (shown once):</div>
          <div style={{fontFamily:'monospace',fontSize:12,marginTop:4}}>Name: {created.name}</div>
          <div style={{fontFamily:'monospace',fontSize:12}}>Key: {created.key}</div>
        </div>
      )}

      <h3 className="section-title">Players & Villages</h3>
      <div style={{display:'grid', gap:14}}>
        {players.map((p:any)=> {
          const playerVillages = villages.filter((v:any) => v.playerId === p.id)
          return (
            <div key={p.id} className="card" style={{position:'relative'}}>
              {/* Player name and tribe in top left */}
              <div style={{position:'absolute', top:'12px', left:'12px', zIndex:10, display:'flex', alignItems:'center', gap:8}}>
                <span className={`badge ${p.tribe || 'NO_TRIBE'}`}>{p.tribe || 'No Tribe'}</span>
                <span style={{fontSize:'16px', fontWeight:700, color:'var(--text)'}}>{p.name}</span>
                <span style={{fontSize:'12px', color:'#6b7280'}}>({p.totalTroops} total troops)</span>
              </div>

              {/* Actions in top right */}
              <div style={{position:'absolute', top:'12px', right:'12px', zIndex:10, display:'flex', gap:8}}>
                <button 
                  className="btn btn-secondary" 
                  onClick={() => regenerateKey(p.id, p.name)}
                  title="Regenerate key"
                  style={{padding:'6px 8px', fontSize:'12px'}}
                >
                  🔑 Regenerate
                </button>
                <button 
                  className="btn btn-danger" 
                  onClick={() => deletePlayer(p.id, p.name)}
                  title="Delete player"
                  style={{padding:'6px 8px', fontSize:'12px'}}
                >
                  🗑️ Delete
                </button>
              </div>

              {/* Villages section */}
              <div style={{marginTop: '50px'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px'}}>
                  <h4 style={{fontSize: '14px', fontWeight: '600'}}>Villages ({playerVillages.length})</h4>
                  <button
                    className="btn btn-primary"
                    onClick={() => setShowVillageForm(p.id)}
                    style={{padding: '4px 8px', fontSize: '12px'}}
                  >
                    ➕ Add Village
                  </button>
                </div>

                {showVillageForm === p.id && (
                  <div style={{
                    marginBottom: '12px',
                    padding: '12px',
                    backgroundColor: '#f9fafb',
                    borderRadius: '6px',
                    border: '1px solid #e5e7eb'
                  }}>
                    <div style={{display: 'grid', gap: '8px'}}>
                      <input
                        type="text"
                        placeholder="Village name"
                        value={newVillage.name}
                        onChange={(e) => setNewVillage({ ...newVillage, name: e.target.value })}
                        className="input"
                      />
                      <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px'}}>
                        <input
                          type="number"
                          placeholder="X coordinate"
                          value={newVillage.x}
                          onChange={(e) => setNewVillage({ ...newVillage, x: e.target.value })}
                          className="input"
                        />
                        <input
                          type="number"
                          placeholder="Y coordinate"
                          value={newVillage.y}
                          onChange={(e) => setNewVillage({ ...newVillage, y: e.target.value })}
                          className="input"
                        />
                      </div>
                      <div style={{display: 'flex', gap: '8px'}}>
                        <button
                          onClick={() => createVillage(p.id)}
                          className="btn btn-primary"
                          style={{padding: '6px 12px', fontSize: '12px'}}
                        >
                          Create Village
                        </button>
                        <button
                          onClick={() => setShowVillageForm(null)}
                          className="btn btn-secondary"
                          style={{padding: '6px 12px', fontSize: '12px'}}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div style={{display: 'grid', gap: '12px'}}>
                  {playerVillages.map((village: any) => (
                    <div key={village.id} style={{
                      padding: '12px',
                      border: '1px solid #e5e7eb',
                      borderRadius: '6px',
                      backgroundColor: '#f9fafb'
                    }}>
                      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px'}}>
                        <div>
                          <span style={{fontWeight: '600'}}>{village.name}</span>
                          <span style={{fontSize: '12px', color: '#6b7280', marginLeft: '8px'}}>
                            [{village.x}|{village.y}]
                          </span>
                        </div>
                        <div style={{display: 'flex', gap: '4px'}}>
                          {village.player.tribe && (
                            <button
                              className="btn btn-secondary"
                              onClick={() => startEditingVillage(village)}
                              style={{padding: '4px 8px', fontSize: '10px'}}
                            >
                              ✏️ Edit
                            </button>
                          )}
                          <button
                            className="btn btn-danger"
                            onClick={() => deleteVillage(village.id)}
                            style={{padding: '4px 8px', fontSize: '10px'}}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>

                      {/* Bulk copy/paste helper (visible in edit mode) */}
                      {editingVillage?.village.id === village.id && (
                        <div style={{marginBottom:'8px', display:'flex', gap:8, alignItems:'center'}}>
                          <label style={{fontSize:12, color:'var(--muted)'}}>Copy/paste:</label>
                          <input
                            type="text"
                            value={bulkText}
                            onChange={(e)=>setBulkText(e.target.value)}
                            placeholder="Total 39268 221 1 195 57 9752 5689 111 0 0 1 (hero ignored)"
                            style={{
                              flex: '1 1 auto',
                              minWidth: 300,
                              padding: '6px 8px',
                              border: '1px solid #d1d5db',
                              borderRadius: 6,
                              fontSize: 12
                            }}
                          />
                          <button className="btn btn-secondary" style={{padding:'6px 8px', fontSize:'12px'}} onClick={applyBulkPaste}>Apply</button>
                        </div>
                      )}

                      {/* Troops table */}
                      {village.player.tribe && TRIBE_UNITS[village.player.tribe as keyof typeof TRIBE_UNITS] ? (
                        <div style={{overflow:'auto'}}>
                          <table className="table" style={{borderCollapse:'collapse', width:'100%'}}>
                            <thead>
                              <tr style={{borderBottom:'2px solid #e5e7eb'}}>
                                {TRIBE_UNITS[village.player.tribe as keyof typeof TRIBE_UNITS].map(unit => (
                                  <th key={unit} style={{textAlign:'center', padding:'8px', fontWeight:600, color:'var(--muted)', minWidth:'60px'}}>
                                    <div style={{display:'flex', flexDirection:'column', alignItems:'center', gap:4}}>
                                      <img
                                        src={iconPaths[unit]}
                                        alt={unit}
                                        style={{
                                          width:'20px',
                                          height:'20px',
                                          objectFit:'contain',
                                          borderRadius:'4px',
                                          backgroundColor:'#f9fafb'
                                        }}
                                        onError={(e) => {
                                          const img = e.currentTarget as HTMLImageElement
                                          const fallback = img.nextElementSibling as HTMLElement
                                          img.style.display = 'none'
                                          if (fallback) fallback.style.display = 'flex'
                                        }}
                                      />
                                      <div style={{
                                        width:'20px',
                                        height:'20px',
                                        backgroundColor:'#f3f4f6',
                                        borderRadius:'4px',
                                        display:'none',
                                        alignItems:'center',
                                        justifyContent:'center',
                                        fontSize:'8px',
                                        color:'#6b7280'
                                      }}>
                                        {unit.split(' ')[0].substring(0, 3)}
                                      </div>
                                      <div style={{fontSize:'10px', fontWeight:500}}>{unit}</div>
                                    </div>
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                {TRIBE_UNITS[village.player.tribe as keyof typeof TRIBE_UNITS].map(unit => {
                                  const isEditing = editingVillage?.village.id === village.id
                                  const count = isEditing && editingVillage
                                    ? (editingVillage.troops[unit] || 0)
                                    : (village.troops && village.troops[unit]) || 0
                                  
                                  return (
                                    <td key={unit} style={{textAlign:'center', padding:'8px', verticalAlign:'middle'}}>
                                      {isEditing ? (
                                        <input
                                          type="number"
                                          min="0"
                                          value={count}
                                          onChange={(e) => updateTroop(unit, Number(e.target.value))}
                                          style={{
                                            width: '80px',
                                            padding: '4px 6px',
                                            border: '1px solid #d1d5db',
                                            borderRadius: '4px',
                                            textAlign: 'center',
                                            fontSize: '12px',
                                            WebkitAppearance: 'none',
                                            MozAppearance: 'textfield',
                                            appearance: 'none'
                                          }}
                                          onWheel={(e) => e.currentTarget.blur()}
                                        />
                                      ) : (
                                        <span style={{fontWeight:600, fontSize:'14px'}}>{count.toLocaleString()}</span>
                                      )}
                                    </td>
                                  )
                                })}
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div style={{textAlign:'center', padding:'20px', color:'var(--muted)', fontStyle:'italic'}}>
                          No tribe selected
                        </div>
                      )}

                      {/* Edit controls */}
                      {editingVillage?.village.id === village.id && (
                        <div style={{marginTop: '8px', display: 'flex', gap: '8px', justifyContent: 'flex-end'}}>
                          <button
                            className="btn btn-primary"
                            style={{padding:'6px 8px', fontSize:'12px'}}
                            onClick={confirmVillageUpdate}
                            title="Update troops"
                          >
                            ✅ Update
                          </button>
                          <button
                            className="btn btn-secondary"
                            style={{padding:'6px 8px', fontSize:'12px'}}
                            onClick={cancelEditingVillage}
                            title="Cancel editing"
                          >
                            ❌ Cancel
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{fontSize:'12px', color:'var(--muted)', marginTop:8}}>
                Created: {new Date(p.createdAt).toLocaleDateString()}
              </div>
              {regeneratedKeys[p.id] && (
                <div style={{fontSize:'12px', fontFamily:'monospace', background:'#f3f4f6', padding:'8px', borderRadius:'4px', border:'1px solid #d1d5db', marginTop:8}}>
                  <div style={{fontWeight:600, marginBottom:4}}>New Key (share with player):</div>
                  <div>{regeneratedKeys[p.id]}</div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </main>
  )
}