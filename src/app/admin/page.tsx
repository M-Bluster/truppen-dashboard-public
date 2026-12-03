'use client'
import { iconPaths } from '@/lib/icons'
import '../../styles/modern.css'
import useSWR from 'swr'
import Link from 'next/link'
import LogoutButton from '@/components/LogoutButton'
import AdminNav from '@/components/AdminNav'
import { useState } from 'react'
import { getTroopStats, TRIBE_UNITS, type Tribe } from '@/lib/tribes'

const fetcher = (url: string) => fetch(url).then(r => r.json())

// Helper function to get leveled troop stats for a player
function getPlayerTroopStats(player: any, unitName: string) {
  if (!player.tribe) return { atk: 0, iDef: 0, cDef: 0 }
  const level = player.troopLevels?.[unitName] || 20
  return getTroopStats(player.tribe, unitName, level)
}

export default function AdminDashboard() {
  const { data, mutate } = useSWR('/api/summary', fetcher)
  const byTribe = data?.byTribe || {}
  const [deleteConfirm, setDeleteConfirm] = useState<{show: boolean, player: any}>({show: false, player: null})
  const [editingPlayer, setEditingPlayer] = useState<{player: any, troops: Record<string, number>, troopLevels: Record<string, number>} | null>(null)
  const [updateConfirm, setUpdateConfirm] = useState<{show: boolean, player: any, troops: Record<string, number>, troopLevels: Record<string, number>} | null>(null)
  const [nameFilter, setNameFilter] = useState('')
  const [tribeFilter, setTribeFilter] = useState('')
  const [tribeSortKeys, setTribeSortKeys] = useState<Record<string, 'created'|'atk'|'idef'|'cdef'|'totaldef'>>({
    'ROMANS': 'created',
    'TEUTONS': 'created', 
    'GAULS': 'created'
  })
  const [sortKey, setSortKey] = useState<'created'|'atk'|'idef'|'cdef'|'totaldef'>('created')
  
  // New player creation state
  const [showAddForm, setShowAddForm] = useState(false)
  const [newPlayerName, setNewPlayerName] = useState('')
  const [newPlayerTribe, setNewPlayerTribe] = useState<'ROMANS' | 'TEUTONS' | 'GAULS' | null>(null)
  const [created, setCreated] = useState<{name:string,key:string}|null>(null)
  
  // Bulk copy-paste state
  const [bulkText, setBulkText] = useState('')
  
  // Player selection state
  const [selectedPlayers, setSelectedPlayers] = useState<Record<string, boolean>>({})

  // Calculate total attack, defense against infantry, and defense against cavalry
  const calculateTotals = () => {
    let totalAttack = 0
    let totalDefenseInfantry = 0
    let totalDefenseCavalry = 0

    // Process each player's troops with their individual levels
    const players = data?.players || []
    players.forEach((player: any) => {
      if (!player.tribe || !player.troops) return

      Object.entries(player.troops).forEach(([unitName, count]: [string, any]) => {
        const countNum = Number(count) || 0
        if (countNum === 0) return

        const unitStats = getPlayerTroopStats(player, unitName)
        totalAttack += unitStats.atk * countNum
        totalDefenseInfantry += unitStats.iDef * countNum
        totalDefenseCavalry += unitStats.cDef * countNum
      })
    })

    return { totalAttack, totalDefenseInfantry, totalDefenseCavalry }
  }

  const { totalAttack, totalDefenseInfantry, totalDefenseCavalry } = calculateTotals()

  function startEditing(player: any) {
    setEditingPlayer({
      player,
      troops: { ...player.troops },
      troopLevels: { ...player.troopLevels }
    })
  }

  function cancelEditing() {
    setEditingPlayer(null)
    setBulkText('')
  }

  function updateTroop(unit: string, value: number) {
    if (!editingPlayer) return
    setEditingPlayer({
      ...editingPlayer,
      troops: {
        ...editingPlayer.troops,
        [unit]: Math.max(0, Math.floor(value))
      }
    })
  }

  function updateTroopLevel(unit: string, value: number) {
    if (!editingPlayer) return
    setEditingPlayer({
      ...editingPlayer,
      troopLevels: {
        ...editingPlayer.troopLevels,
        [unit]: Math.max(0, Math.min(20, Math.floor(value)))
      }
    })
  }

  function applyBulkPaste() {
    if (!editingPlayer) return
    const numbers = (bulkText.match(/\d+/g) || []).map(n => Math.max(0, Math.floor(Number(n))))
    if (numbers.length === 0) return
    const target = TRIBE_UNITS[editingPlayer.player.tribe as keyof typeof TRIBE_UNITS]
    if (!target) return
    const next: Record<string, number> = { ...editingPlayer.troops }
    // Ignore extra values (e.g., trailing hero count). Only map first N = units.length values
    const limit = Math.min(numbers.length, target.length)
    for (let i = 0; i < limit; i++) {
      next[target[i]] = numbers[i] || 0
    }
    setEditingPlayer({ ...editingPlayer, troops: next })
  }

  async function createPlayer(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/admin/players', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newPlayerName, tribe: newPlayerTribe })
    })
    const json = await res.json()
    if (res.ok) { 
      setCreated({ name: json.player.name, key: json.key }); 
      setNewPlayerName(''); 
      setNewPlayerTribe(null);
      setShowAddForm(false);
      mutate() 
    }
    else alert(json.error || 'Failed')
  }

  // Initialize selected players (all selected by default)
  if (data?.players && Object.keys(selectedPlayers).length === 0) {
    const initialSelection: Record<string, boolean> = {}
    data.players.forEach((player: any) => {
      initialSelection[player.id] = true
    })
    setSelectedPlayers(initialSelection)
  }

  function togglePlayerSelection(playerId: string) {
    setSelectedPlayers(prev => ({
      ...prev,
      [playerId]: !prev[playerId]
    }))
  }

  function selectAllPlayers() {
    if (!data?.players) return
    const allSelected: Record<string, boolean> = {}
    data.players.forEach((player: any) => {
      allSelected[player.id] = true
    })
    setSelectedPlayers(allSelected)
  }

  function deselectAllPlayers() {
    if (!data?.players) return
    const noneSelected: Record<string, boolean> = {}
    data.players.forEach((player: any) => {
      noneSelected[player.id] = false
    })
    setSelectedPlayers(noneSelected)
  }

  function setTribeSortKey(tribe: string, sortKey: 'created'|'atk'|'idef'|'cdef'|'totaldef') {
    setTribeSortKeys(prev => ({
      ...prev,
      [tribe]: sortKey
    }))
  }

  function exportToCSV() {
    if (!data?.players) return

    const tribes = ['GAULS', 'ROMANS', 'TEUTONS'] as const
    let csvContent = ''

    tribes.forEach(tribe => {
      const tribePlayers = data.players.filter((p: any) => p.tribe === tribe && selectedPlayers[p.id])
      if (tribePlayers.length === 0) return

      // Add tribe header
      csvContent += `${tribe}\n`
      
      // Add troop names header
      const units = TRIBE_UNITS[tribe]
      const header = ['Player Name', ...units].join(',')
      csvContent += header + '\n'

      // Add player data
      tribePlayers.forEach((player: any) => {
        const playerData = [player.name, ...units.map(unit => player.troops?.[unit] || 0)]
        csvContent += playerData.join(',') + '\n'
      })

      // Add totals row
      const totals = units.map(unit => {
        return tribePlayers.reduce((sum: number, player: any) => {
          return sum + ((player.troops && player.troops[unit]) || 0)
        }, 0)
      })
      const totalsRow = ['Total', ...totals].join(',')
      csvContent += totalsRow + '\n'

      // Add empty line between tribes
      csvContent += '\n'
    })

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `travian-troops-export-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  function confirmUpdate() {
    if (!editingPlayer) return
    setUpdateConfirm({
      show: true,
      player: editingPlayer.player,
      troops: editingPlayer.troops,
      troopLevels: editingPlayer.troopLevels
    })
  }

  async function performUpdate() {
    if (!updateConfirm) return
    
    const res = await fetch(`/api/admin/players/${updateConfirm.player.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ troops: updateConfirm.troops, troopLevels: updateConfirm.troopLevels })
    })
    
    if (res.ok) {
      setUpdateConfirm(null)
      setEditingPlayer(null)
      setBulkText('')
      mutate()
    } else {
      alert('Failed to update troops')
    }
  }

  async function confirmDelete() {
    if (!deleteConfirm.player) return
    await fetch(`/api/admin/players/${deleteConfirm.player.id}`, { method: 'DELETE' })
    setDeleteConfirm({show: false, player: null})
    window.location.reload()
  }

  return (
    <main className="page page-admin container-like">
      <div style={{position: 'relative', marginBottom: '24px'}}>
        <h1 style={{fontSize:'22px',fontWeight:700}}>Admin Dashboard</h1>
        <div style={{position: 'absolute', top: 0, right: 0, display: 'flex', gap: '8px', alignItems: 'center'}}>
          <button 
            className="btn btn-secondary" 
            onClick={exportToCSV}
            style={{padding: '8px 12px', fontSize: '14px'}}
            title="Export all players to CSV"
          >
            📊 Export to CSV
          </button>
          <LogoutButton target="admin" />
        </div>
      </div>

      <AdminNav />

      {/* New Player Creation Form */}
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
            value={newPlayerName} 
            onChange={e=>setNewPlayerName(e.target.value)}
            autoFocus
          />
          <select
            value={newPlayerTribe || ''}
            onChange={(e) => setNewPlayerTribe(e.target.value as 'ROMANS' | 'TEUTONS' | 'GAULS' | null || null)}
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
              setNewPlayerName('')
              setNewPlayerTribe(null)
            }}
          >
            Cancel
          </button>
        </form>
      )}

      {created && (
        <div className="card" style={{background:'rgba(254,243,199,0.6)', borderColor:'rgba(245,158,11,0.6)', marginBottom: '20px'}}>
          <div style={{fontWeight:600}}>Share this with the player (shown once):</div>
          <div style={{fontFamily:'monospace',fontSize:12,marginTop:4}}>Name: {created.name}</div>
          <div style={{fontFamily:'monospace',fontSize:12}}>Key: {created.key}</div>
        </div>
      )}

      <div className="stats">
        <div className="stat"><div className="label">Players</div><div className="value">{data?.totalPlayers ?? '—'}</div></div>
        <div className="stat"><div className="label">Total Attack</div><div className="value">{totalAttack.toLocaleString()}</div></div>
        <div className="stat"><div className="label">Def vs Infantry</div><div className="value">{totalDefenseInfantry.toLocaleString()}</div></div>
        <div className="stat"><div className="label">Def vs Cavalry</div><div className="value">{totalDefenseCavalry.toLocaleString()}</div></div>
      </div>

      {/* Player selection controls */}
      <div style={{display:'flex', alignItems:'center', gap:12, marginTop:12, marginBottom:8}}>
        <label style={{fontSize:12, color:'var(--muted)'}}>Player selection:</label>
        <button 
          className="btn btn-secondary" 
          onClick={selectAllPlayers}
          style={{padding:'4px 8px', fontSize:'12px'}}
        >
          Select All
        </button>
        <button 
          className="btn btn-secondary" 
          onClick={deselectAllPlayers}
          style={{padding:'4px 8px', fontSize:'12px'}}
        >
          Deselect All
        </button>
        <span style={{fontSize:12, color:'var(--muted)'}}>
          {Object.values(selectedPlayers).filter(Boolean).length}/{Object.keys(selectedPlayers).length} selected
        </span>
      </div>

      {/* Detailed troop breakdown */}
      <div style={{display:'grid', gap:20, marginTop:20}}>
        {(['ROMANS','TEUTONS','GAULS'] as const).map(tribe => {
          const tribeData = byTribe[tribe]
          if (!tribeData || tribeData.players === 0) return null

          // Get players for this tribe
          const tribePlayers = (data?.players ?? [])
            .filter((p: any) => p.tribe === tribe)
            .sort((a:any, b:any) => {
              const currentSortKey = tribeSortKeys[tribe] || 'created'
              if (currentSortKey === 'created') {
                return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
              }
              const units = TRIBE_UNITS[tribe]
              const calc = (p:any) => {
                let atk=0, idef=0, cdef=0
                for (const u of units) {
                  const n = p.troops?.[u] || 0
                  const unitStats = getPlayerTroopStats(p, u)
                  atk += unitStats.atk * n
                  idef += unitStats.iDef * n
                  cdef += unitStats.cDef * n
                }
                return { atk, idef, cdef, totaldef: idef + cdef }
              }
              const A = calc(a)
              const B = calc(b)
              if (currentSortKey === 'atk') return B.atk - A.atk
              if (currentSortKey === 'idef') return B.idef - A.idef
              if (currentSortKey === 'cdef') return B.cdef - A.cdef
              if (currentSortKey === 'totaldef') return B.totaldef - A.totaldef
              return 0
            })

          return (
            <div key={tribe} className="card" style={{position:'relative'}}>
              {/* Tribe name and player count in top left */}
              <div style={{position:'absolute', top:'12px', left:'12px', zIndex:10, display:'flex', alignItems:'center', gap:8}}>
                <span className={`badge ${tribe}`}>{tribe}</span>
                <span style={{fontSize:'16px', fontWeight:700, color:'var(--text)'}}>
                  {tribeData.players} player{tribeData.players > 1 ? 's' : ''}
                </span>
              </div>

              {/* Tribe sorting control in top right */}
              <div style={{position:'absolute', top:'12px', right:'12px', zIndex:10, display:'flex', alignItems:'center', gap:8}}>
                <label style={{fontSize:'12px', color:'var(--muted)'}}>Sort:</label>
                <select
                  value={tribeSortKeys[tribe] || 'created'}
                  onChange={(e)=>setTribeSortKey(tribe, e.target.value as any)}
                  style={{
                    padding: '4px 8px',
                    border: '1px solid #d1d5db',
                    borderRadius: '6px',
                    fontSize: '12px',
                    backgroundColor: '#fff',
                    minWidth: '120px'
                  }}
                >
                  <option value="created">Created</option>
                  <option value="atk">Attack</option>
                  <option value="idef">Def vs Infantry</option>
                  <option value="cdef">Def vs Cavalry</option>
                  <option value="totaldef">Total Defense</option>
                </select>
              </div>

              {/* Troops table */}
              <div style={{marginTop:'50px', overflow:'auto'}}>
                <table className="table" style={{borderCollapse:'collapse', width:'100%'}}>
                  <thead>
                    <tr style={{borderBottom:'2px solid #e5e7eb'}}>
                      <th style={{textAlign:'center', padding:'8px', fontWeight:600, color:'var(--muted)', minWidth:'40px'}}>
                        <input
                          type="checkbox"
                          checked={tribePlayers.every((p: any) => selectedPlayers[p.id])}
                          onChange={() => {
                            const allSelected = tribePlayers.every((p: any) => selectedPlayers[p.id])
                            if (allSelected) {
                              // Deselect all players in this tribe
                              tribePlayers.forEach((p: any) => {
                                setSelectedPlayers(prev => ({ ...prev, [p.id]: false }))
                              })
                            } else {
                              // Select all players in this tribe
                              tribePlayers.forEach((p: any) => {
                                setSelectedPlayers(prev => ({ ...prev, [p.id]: true }))
                              })
                            }
                          }}
                          style={{transform: 'scale(1.2)'}}
                        />
                      </th>
                      <th style={{textAlign:'left', padding:'8px', fontWeight:600, color:'var(--muted)', minWidth:'120px'}}>Player</th>
                      {TRIBE_UNITS[tribe].map(unit => (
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
                    {tribePlayers.map((player: any) => (
                      <tr key={player.id}>
                        <td style={{textAlign:'center', padding:'8px', verticalAlign:'middle'}}>
                          <input
                            type="checkbox"
                            checked={selectedPlayers[player.id] || false}
                            onChange={() => togglePlayerSelection(player.id)}
                            style={{transform: 'scale(1.2)'}}
                          />
                        </td>
                        <td style={{textAlign:'left', padding:'8px', verticalAlign:'middle', fontWeight:600, fontSize:'14px'}}>
                          {player.name}
                        </td>
                        {TRIBE_UNITS[tribe].map(unit => {
                          const count = (player.troops && player.troops[unit]) || 0
                          const level = (player.troopLevels && player.troopLevels[unit]) || 20
                          return (
                            <td key={unit} style={{textAlign:'center', padding:'8px', verticalAlign:'middle'}}>
                              <div style={{display:'flex', flexDirection:'column', gap:'2px', alignItems:'center'}}>
                                <span style={{fontWeight:600, fontSize:'14px'}}>{count.toLocaleString()}</span>
                                <span style={{fontSize:'10px', color:'var(--muted)'}}>L{level}</span>
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                    
                    {/* Tribe Totals Row */}
                    <tr style={{borderTop:'2px solid #e5e7eb', backgroundColor:'#e5e7eb'}}>
                      <td style={{textAlign:'center', padding:'8px', verticalAlign:'middle', backgroundColor:'#e5e7eb'}}>
                        <span style={{fontSize:'12px', color:'var(--muted)'}}>
                          {tribePlayers.filter((p: any) => selectedPlayers[p.id]).length}/{tribePlayers.length}
                        </span>
                      </td>
                      <td style={{textAlign:'left', padding:'8px', verticalAlign:'middle', fontWeight:700, fontSize:'14px', color:'var(--text)', backgroundColor:'#e5e7eb'}}>
                        Total
                      </td>
                      {TRIBE_UNITS[tribe].map(unit => {
                        const totalCount = tribePlayers
                          .filter((player: any) => selectedPlayers[player.id])
                          .reduce((sum: number, player: any) => {
                            return sum + ((player.troops && player.troops[unit]) || 0)
                          }, 0)
                        return (
                          <td key={unit} style={{textAlign:'center', padding:'8px', verticalAlign:'middle', backgroundColor:'#e5e7eb'}}>
                            <span style={{fontWeight:700, fontSize:'14px', color:'var(--text)'}}>{totalCount.toLocaleString()}</span>
                          </td>
                        )
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )
        })}
      </div>

      <section style={{marginTop:20}}>
        <div className="section-head" style={{margin:'12px 0'}}>
          <h3 className="section-title">Players</h3>
        </div>
        
        {/* Filters & Ordering */}
        <div style={{marginBottom:16, display:'flex', gap:12, alignItems:'center', flexWrap:'wrap'}}>
          <input
            type="text"
            placeholder="Filter by player name..."
            value={nameFilter}
            onChange={(e) => setNameFilter(e.target.value)}
            style={{
              width: '300px',
              padding: '8px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              marginRight: '12px'
            }}
          />
          <select
            value={tribeFilter}
            onChange={(e) => setTribeFilter(e.target.value)}
            style={{
              padding: '8px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              backgroundColor: '#fff'
            }}
          >
            <option value="">All Tribes</option>
            <option value="ROMANS">Romans</option>
            <option value="TEUTONS">Teutons</option>
            <option value="GAULS">Gauls</option>
            <option value="NO_TRIBE">No Tribe</option>
          </select>

          <select
            value={sortKey}
            onChange={(e)=>setSortKey(e.target.value as any)}
            style={{
              padding: '8px 12px',
              border: '1px solid #d1d5db',
              borderRadius: '8px',
              fontSize: '14px',
              backgroundColor: '#fff'
            }}
            title="Order players"
          >
            <option value="created">Created (oldest first)</option>
            <option value="atk">Attack strength</option>
            <option value="idef">Defense vs infantry</option>
            <option value="cdef">Defense vs cavalry</option>
            <option value="totaldef">Total defense</option>
          </select>
        </div>
        
        <div style={{display:'grid', gap:16}}>
          {(data?.players ?? [])
            .filter((p: any) => {
              const nameMatches = nameFilter === '' || 
                p.name.toLowerCase().includes(nameFilter.toLowerCase())
              const tribeMatches = tribeFilter === '' || 
                (tribeFilter === 'NO_TRIBE' ? !p.tribe : p.tribe === tribeFilter)
              return nameMatches && tribeMatches
            })
            .sort((a: any, b: any) => {
              if (sortKey === 'created') {
                return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
              }
              const unitsA = TRIBE_UNITS[a.tribe as keyof typeof TRIBE_UNITS] || []
              const unitsB = TRIBE_UNITS[b.tribe as keyof typeof TRIBE_UNITS] || []
              const calc = (p:any, units: readonly string[]) => {
                let atk=0, idef=0, cdef=0
                for (const u of units) {
                  const n = p.troops?.[u] || 0
                  const unitStats = getPlayerTroopStats(p, u)
                  atk += unitStats.atk * n
                  idef += unitStats.iDef * n
                  cdef += unitStats.cDef * n
                }
                return {atk, idef, cdef, totaldef: idef + cdef}
              }
              const A = calc(a, unitsA)
              const B = calc(b, unitsB)
              if (sortKey === 'atk') return B.atk - A.atk
              if (sortKey === 'idef') return B.idef - A.idef
              if (sortKey === 'cdef') return B.cdef - A.cdef
              if (sortKey === 'totaldef') return B.totaldef - A.totaldef
              return 0
            })
            .map((p:any)=> (
            <div key={p.id} className="card" style={{position:'relative'}}>
              {/* Player name and tribe in top left */}
              <div style={{position:'absolute', top:'12px', left:'12px', zIndex:10, display:'flex', alignItems:'center', gap:8}}>
                <span className={`badge ${p.tribe || 'NO_TRIBE'}`}>{p.tribe || 'No Tribe'}</span>
                <span style={{fontSize:'16px', fontWeight:700, color:'var(--text)'}}>{p.name}</span>
              </div>

              {/* Actions in top right */}
              <div style={{position:'absolute', top:'12px', right:'12px', zIndex:10, display:'flex', gap:8}}>
                {p.tribe ? (
                  editingPlayer?.player.id === p.id ? (
                    <>
                      <button
                        className="btn btn-primary"
                        style={{padding:'6px 8px', fontSize:'12px'}}
                        onClick={confirmUpdate}
                        title="Update troops"
                      >
                        ✅ Update
                      </button>
                      <button
                        className="btn btn-secondary"
                        style={{padding:'6px 8px', fontSize:'12px'}}
                        onClick={cancelEditing}
                        title="Cancel editing"
                      >
                        ❌ Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        className="btn btn-secondary"
                        style={{padding:'6px 8px', fontSize:'12px'}}
                        onClick={() => startEditing(p)}
                        title="Edit troops"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        className="btn btn-danger"
                        style={{padding:'6px 8px', fontSize:'12px'}}
                        onClick={() => setDeleteConfirm({show: true, player: p})}
                        title="Delete player"
                      >
                        🗑️
                      </button>
                    </>
                  )
                ) : (
                  <button
                    className="btn btn-danger"
                    style={{padding:'6px 8px', fontSize:'12px'}}
                    onClick={() => setDeleteConfirm({show: true, player: p})}
                    title="Delete player"
                  >
                    🗑️
                  </button>
                )}
              </div>

              {/* Bulk copy/paste helper (visible in edit mode) */}
              {editingPlayer?.player.id === p.id && (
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

              {/* Troops table */}
              <div style={{marginTop: editingPlayer?.player.id === p.id ? '8px' : '50px', overflow:'auto'}}>
                {p.tribe && TRIBE_UNITS[p.tribe as keyof typeof TRIBE_UNITS] ? (
                  <table className="table" style={{borderCollapse:'collapse', width:'100%'}}>
                    <thead>
                      <tr style={{borderBottom:'2px solid #e5e7eb'}}>
                        {TRIBE_UNITS[p.tribe as keyof typeof TRIBE_UNITS].map(unit => (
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
                        {TRIBE_UNITS[p.tribe as keyof typeof TRIBE_UNITS].map(unit => {
                          const isEditing = editingPlayer?.player.id === p.id
                          const count = isEditing && editingPlayer
                            ? (editingPlayer.troops[unit] || 0)
                            : (p.troops && p.troops[unit]) || 0
                          const level = isEditing && editingPlayer
                            ? (editingPlayer.troopLevels[unit] || 20)
                            : (p.troopLevels && p.troopLevels[unit]) || 20
                          
                          return (
                            <td key={unit} style={{textAlign:'center', padding:'8px', verticalAlign:'middle'}}>
                              <div style={{display:'flex', flexDirection:'column', gap:'4px', alignItems:'center'}}>
                                {isEditing ? (
                                  <>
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
                                    <input
                                      type="number"
                                      min="0"
                                      max="20"
                                      value={level}
                                      onChange={(e) => updateTroopLevel(unit, Number(e.target.value))}
                                      style={{
                                        width: '50px',
                                        padding: '2px 4px',
                                        border: '1px solid #d1d5db',
                                        borderRadius: '4px',
                                        textAlign: 'center',
                                        fontSize: '10px',
                                        WebkitAppearance: 'none',
                                        MozAppearance: 'textfield',
                                        appearance: 'none'
                                      }}
                                      onWheel={(e) => e.currentTarget.blur()}
                                      title={`Level ${level}`}
                                    />
                                  </>
                                ) : (
                                  <>
                                    <span style={{fontWeight:600, fontSize:'14px'}}>{count.toLocaleString()}</span>
                                    <span style={{fontSize:'10px', color:'var(--muted)'}}>L{level}</span>
                                  </>
                                )}
                              </div>
                            </td>
                          )
                        })}
                      </tr>
                    </tbody>
                  </table>
                ) : (
                  <div style={{textAlign:'center', padding:'20px', color:'var(--muted)', fontStyle:'italic'}}>
                    No tribe selected
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Custom Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div style={{
          position:'fixed',
          top:0,
          left:0,
          right:0,
          bottom:0,
          backgroundColor:'rgba(0,0,0,0.8)',
          display:'flex',
          alignItems:'center',
          justifyContent:'center',
          zIndex:1000
        }}>
          <div className="card" style={{maxWidth:400, margin:20, backgroundColor:'#ffffff', border:'2px solid #dc2626', boxShadow:'0 20px 40px rgba(0,0,0,0.3)'}}>
            <h3 style={{fontSize:'18px',fontWeight:700,marginBottom:12}}>Confirm Delete</h3>
            <p style={{color:'var(--muted)', marginBottom:20}}>
              Are you sure you want to delete player <strong>{deleteConfirm.player?.name}</strong>?
              This action cannot be undone.
            </p>
            <div style={{display:'flex', gap:12, justifyContent:'flex-end'}}>
              <button
                className="btn btn-secondary"
                onClick={() => setDeleteConfirm({show: false, player: null})}
              >
                Cancel
              </button>
              <button
                className="btn btn-danger"
                onClick={confirmDelete}
              >
                Delete Player
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Update Confirmation Modal */}
      {updateConfirm && (
        <div style={{
          position:'fixed',
          top:0,
          left:0,
          right:0,
          bottom:0,
          backgroundColor:'rgba(0,0,0,0.8)',
          display:'flex',
          alignItems:'center',
          justifyContent:'center',
          zIndex:1000
        }}>
          <div className="card" style={{maxWidth:400, margin:20, backgroundColor:'#ffffff', border:'2px solid #10b981', boxShadow:'0 20px 40px rgba(0,0,0,0.3)'}}>
            <h3 style={{fontSize:'18px',fontWeight:700,marginBottom:12}}>Confirm Update</h3>
            <p style={{color:'var(--muted)', marginBottom:20}}>
              Are you sure you want to update the troops for player <strong>{updateConfirm.player?.name}</strong>?
              This will overwrite their current troop numbers.
            </p>
            <div style={{display:'flex', gap:12, justifyContent:'flex-end'}}>
              <button
                className="btn btn-secondary"
                onClick={() => setUpdateConfirm(null)}
              >
                Cancel
              </button>
              <button
                className="btn btn-primary"
                onClick={performUpdate}
              >
                Update Troops
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
