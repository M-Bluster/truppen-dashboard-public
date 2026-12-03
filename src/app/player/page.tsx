'use client'
import { iconPaths } from '@/lib/icons'
import { TRIBE_UNITS } from '@/lib/tribes'
import '../../styles/modern.css'
import useSWR from 'swr'
import { useState } from 'react'
import LogoutButton from '@/components/LogoutButton'
import TroopDisplay from '@/components/TroopDisplay'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function PlayerHome() {
  const { data, mutate } = useSWR('/api/player/me', fetcher)
  const p = data?.player
  const [troops, setTroops] = useState<Record<string, number>>({})
  const [isEditing, setIsEditing] = useState(false)
  const [editingTroops, setEditingTroops] = useState<Record<string, number>>({})
  const [updateConfirm, setUpdateConfirm] = useState(false)
  const [bulkText, setBulkText] = useState('')

  if (!p) return <main>Loading…</main>
  if (!p.tribe) return <ChooseTribe onChosen={()=>mutate()} />

  // Initialize troops state when player data is available
  if (Object.keys(troops).length === 0 && p.troops) {
    setTroops(p.troops)
  }

  const units = TRIBE_UNITS[p.tribe as keyof typeof TRIBE_UNITS]

  function startEditing() {
    setEditingTroops({ ...troops })
    setIsEditing(true)
  }

  function cancelEditing() {
    setIsEditing(false)
    setEditingTroops({})
  }

  function updateTroop(unit: string, value: number) {
    setEditingTroops(prev => ({ ...prev, [unit]: Math.max(0, Math.floor(value)) }))
  }

  function applyBulkPaste() {
    const numbers = (bulkText.match(/\d+/g) || []).map(n => Math.max(0, Math.floor(Number(n))))
    if (numbers.length === 0) return
    const target = TRIBE_UNITS[p.tribe as keyof typeof TRIBE_UNITS]
    const next: Record<string, number> = { ...editingTroops }
    // Ignore extra values (e.g., trailing hero count). Only map first N = units.length values
    const limit = Math.min(numbers.length, target.length)
    for (let i = 0; i < limit; i++) {
      next[target[i]] = numbers[i] || 0
    }
    setEditingTroops(next)
  }

  function confirmUpdate() {
    setUpdateConfirm(true)
  }

  async function performUpdate() {
    const res = await fetch('/api/player/me', {
      method: 'PATCH', headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ troops: editingTroops })
    })
    if (res.ok) {
      setTroops(editingTroops)
      setIsEditing(false)
      setEditingTroops({})
      setUpdateConfirm(false)
      mutate()
    } else {
      alert('Failed to update troops')
    }
  }

  return (
    <main className="page page-player container-like">
      <div style={{position: 'relative', marginBottom: '24px'}}>
        <div className="card identity" style={{display: 'inline-flex', alignItems: 'center', gap: '12px'}}>
          <span className={`badge ${p.tribe}`}>{p.tribe}</span>
          <div>
            <div style={{fontSize:12,color:'var(--muted)'}}>Logged in as</div>
            <div style={{fontWeight:700}}>{p.name}</div>
          </div>
        </div>
        <div style={{position: 'absolute', top: 0, right: 0}}>
        <LogoutButton target="player" />
      </div>
      </div>

      <div className="card" style={{position:'relative'}}>
        {/* Player name and tribe in top left */}
        <div style={{position:'absolute', top:'12px', left:'12px', zIndex:10, display:'flex', alignItems:'center', gap:8}}>
          <span className={`badge ${p.tribe}`}>{p.tribe}</span>
          <span style={{fontSize:'16px', fontWeight:700, color:'var(--text)'}}>{p.name}</span>
        </div>

        {/* Actions in top right */}
        <div style={{position:'absolute', top:'12px', right:'12px', zIndex:10, display:'flex', gap:8, alignItems:'center'}}>
          {isEditing ? (
            <>
              <button className="btn btn-primary" style={{padding:'6px 8px', fontSize:'12px'}} onClick={confirmUpdate} title="Update troops">✅ Update</button>
              <button className="btn btn-secondary" style={{padding:'6px 8px', fontSize:'12px'}} onClick={cancelEditing} title="Cancel editing">❌ Cancel</button>
            </>
          ) : (
            <button className="btn btn-secondary" style={{padding:'6px 8px', fontSize:'12px'}} onClick={startEditing} title="Edit troops">✏️ Edit</button>
          )}
        </div>

        {/* Bulk copy/paste helper (visible in edit mode) */}
        {isEditing && (
          <div style={{marginTop:'48px', marginBottom:'8px', display:'flex', gap:8, alignItems:'center'}}>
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

        {/* Player troops table */}
        <div style={{marginTop: isEditing ? '8px' : '50px', overflow:'auto'}}>
          <table className="table" style={{borderCollapse:'collapse', width:'100%'}}>
            <thead>
              <tr style={{borderBottom:'2px solid #e5e7eb'}}>
                {units.map(unit => (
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
                {units.map(unit => {
                  const count = isEditing ? (editingTroops[unit] || 0) : (troops[unit] || 0)
                  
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
      </div>

      {/* Custom Update Confirmation Modal */}
      {updateConfirm && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{
            maxWidth: '400px',
            width: '90%',
            border: '2px solid #10b981',
            backgroundColor: 'white'
          }}>
            <h3 style={{margin: '0 0 16px 0', fontSize: '18px', fontWeight: 700, color: 'var(--text)'}}>Confirm Update</h3>
            <p style={{margin: '0 0 20px 0', fontSize: '14px', color: 'var(--text)'}}>
              Are you sure you want to update your troops? This will overwrite your current troop numbers.
            </p>
            <div style={{display: 'flex', gap: '12px', justifyContent: 'flex-end'}}>
              <button className="btn btn-secondary" onClick={() => setUpdateConfirm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={performUpdate}>Update Troops</button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function ChooseTribe({ onChosen }: { onChosen: ()=>void }) {
  const [tribe, setTribe] = useState('ROMANS')
  async function save() {
    const res = await fetch('/api/player/me', {
      method: 'PATCH', headers: { 'Content-Type':'application/json' },
      body: JSON.stringify({ tribe })
    })
    if (res.ok) onChosen(); else alert('Failed to set tribe')
  }
  return (
    <main className="page page-player container-like">
      <div className="card" style={{maxWidth:1000, margin:'0 auto'}}>
        <h2 style={{fontSize:'20px',fontWeight:700, textAlign:'center', marginBottom:'24px'}}>Choose your tribe</h2>
        
        {/* Visual Tribe Selection */}
        <div style={{display: 'flex', gap: '20px', justifyContent: 'center', marginBottom: '24px'}}>
          <div 
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              cursor: 'pointer',
              padding: '12px',
              borderRadius: '12px',
              border: tribe === 'ROMANS' ? '3px solid #10b981' : '3px solid transparent',
              backgroundColor: tribe === 'ROMANS' ? '#f0fdf4' : 'transparent',
              transition: 'all 0.2s ease'
            }}
            onClick={() => setTribe('ROMANS')}
            title="Romans"
          >
            <img
              src={iconPaths.ROMANS}
              alt="Romans"
              style={{
                width: '150px',
                height: '200px',
                objectFit: 'contain',
                borderRadius: '12px',
                backgroundColor: '#f9fafb',
                marginBottom: '8px'
              }}
              onError={(e) => {
                const img = e.currentTarget as HTMLImageElement
                img.style.display = 'none'
                const fallback = img.nextElementSibling as HTMLElement
                if (fallback) fallback.style.display = 'flex'
              }}
            />
            <div style={{
              width: '150px',
              height: '200px',
              backgroundColor: '#f3f4f6',
              borderRadius: '12px',
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              color: '#6b7280',
              marginBottom: '8px'
            }}>
              ROM
            </div>
            <span style={{fontSize: '14px', fontWeight: 600, color: 'var(--text)'}}>Romans</span>
          </div>
          
          <div 
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              cursor: 'pointer',
              padding: '12px',
              borderRadius: '12px',
              border: tribe === 'TEUTONS' ? '3px solid #10b981' : '3px solid transparent',
              backgroundColor: tribe === 'TEUTONS' ? '#f0fdf4' : 'transparent',
              transition: 'all 0.2s ease'
            }}
            onClick={() => setTribe('TEUTONS')}
            title="Teutons"
          >
            <img
              src={iconPaths.TEUTONS}
              alt="Teutons"
              style={{
                width: '150px',
                height: '200px',
                objectFit: 'contain',
                borderRadius: '12px',
                backgroundColor: '#f9fafb',
                marginBottom: '8px'
              }}
              onError={(e) => {
                const img = e.currentTarget as HTMLImageElement
                img.style.display = 'none'
                const fallback = img.nextElementSibling as HTMLElement
                if (fallback) fallback.style.display = 'flex'
              }}
            />
            <div style={{
              width: '150px',
              height: '200px',
              backgroundColor: '#f3f4f6',
              borderRadius: '12px',
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              color: '#6b7280',
              marginBottom: '8px'
            }}>
              TEU
            </div>
            <span style={{fontSize: '14px', fontWeight: 600, color: 'var(--text)'}}>Teutons</span>
      </div>
          
          <div 
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              cursor: 'pointer',
              padding: '12px',
              borderRadius: '12px',
              border: tribe === 'GAULS' ? '3px solid #10b981' : '3px solid transparent',
              backgroundColor: tribe === 'GAULS' ? '#f0fdf4' : 'transparent',
              transition: 'all 0.2s ease'
            }}
            onClick={() => setTribe('GAULS')}
            title="Gauls"
          >
            <img
              src={iconPaths.GAULS}
              alt="Gauls"
              style={{
                width: '150px',
                height: '200px',
                objectFit: 'contain',
                borderRadius: '12px',
                backgroundColor: '#f9fafb',
                marginBottom: '8px'
              }}
              onError={(e) => {
                const img = e.currentTarget as HTMLImageElement
                img.style.display = 'none'
                const fallback = img.nextElementSibling as HTMLElement
                if (fallback) fallback.style.display = 'flex'
              }}
            />
            <div style={{
              width: '150px',
              height: '200px',
              backgroundColor: '#f3f4f6',
              borderRadius: '12px',
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '16px',
              color: '#6b7280',
              marginBottom: '8px'
            }}>
              GAU
      </div>
            <span style={{fontSize: '14px', fontWeight: 600, color: 'var(--text)'}}>Gauls</span>
      </div>
    </div>
        
        <button onClick={save} className="btn btn-primary" style={{width:'100%'}}>Save</button>
      </div>
    </main>
  )
}
