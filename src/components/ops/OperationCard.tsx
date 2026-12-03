'use client'
import { useState } from 'react'
import { COMMON_UNIT_SPEEDS_FPH } from '@/lib/unit-speeds'

interface OperationRow {
  id: string
  target: {
    name: string
    x: number
    y: number
  }
  unitSpeedFph: number
  tsLevel: number
  serverSpeed: number
  ruleset: string
  distance: number
  flightMs: number
  sendAt: string
  note?: string
}

interface OperationAssignment {
  id: string
  attackerVillage: {
    name: string
    x: number
    y: number
    player: {
      name: string
      tribe: string
    }
  }
  rows: OperationRow[]
}

interface OperationCardProps {
  assignment: OperationAssignment
  operationId: string
}

export default function OperationCard({ assignment, operationId }: OperationCardProps) {
  const [editingRow, setEditingRow] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const formatFlightTime = (ms: number) => {
    const hours = Math.floor(ms / 3600000)
    const minutes = Math.floor((ms % 3600000) / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const handleRowUpdate = async (rowId: string, field: string, value: any) => {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/operations/${operationId}/rows/${rowId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [field]: value })
      })

      if (res.ok) {
        // Refresh the page or update local state
        window.location.reload()
      } else {
        alert('Failed to update row')
      }
    } catch (error) {
      alert('Failed to update row')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card">
      <div style={{ marginBottom: '16px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: '600' }}>
          {assignment.attackerVillage.player.name}
          <span className={`badge badge-${assignment.attackerVillage.player.tribe}`} style={{ marginLeft: '8px' }}>
            {assignment.attackerVillage.player.tribe}
          </span>
        </h3>
        <div style={{ fontSize: '12px', color: '#6b7280' }}>
          {assignment.attackerVillage.name} [{assignment.attackerVillage.x}|{assignment.attackerVillage.y}]
        </div>
      </div>

      <div style={{ overflow: 'auto' }}>
        <table className="table" style={{ borderCollapse: 'collapse', width: '100%' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Target</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Coords</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Distance</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Unit Speed</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>TS Level</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Server Speed</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Ruleset</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Flight Time</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Send Time</th>
              <th style={{ textAlign: 'left', padding: '8px', fontWeight: '600', color: '#374151' }}>Note</th>
            </tr>
          </thead>
          <tbody>
            {assignment.rows.map((row) => (
              <tr key={row.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '8px' }}>{row.target.name}</td>
                <td style={{ padding: '8px' }}>[{row.target.x}|{row.target.y}]</td>
                <td style={{ padding: '8px' }}>{row.distance.toFixed(1)}</td>
                <td style={{ padding: '8px' }}>
                  {editingRow === row.id ? (
                    <select
                      value={row.unitSpeedFph}
                      onChange={(e) => handleRowUpdate(row.id, 'unitSpeedFph', parseFloat(e.target.value))}
                      style={{
                        padding: '4px 6px',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px',
                        fontSize: '12px',
                        minWidth: '60px'
                      }}
                    >
                      {COMMON_UNIT_SPEEDS_FPH.map(speed => (
                        <option key={speed} value={speed}>{speed}</option>
                      ))}
                    </select>
                  ) : (
                    <span 
                      onClick={() => setEditingRow(row.id)}
                      style={{ cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      {row.unitSpeedFph}
                    </span>
                  )}
                </td>
                <td style={{ padding: '8px' }}>
                  {editingRow === row.id ? (
                    <input
                      type="number"
                      min="0"
                      max="20"
                      value={row.tsLevel}
                      onChange={(e) => handleRowUpdate(row.id, 'tsLevel', parseInt(e.target.value))}
                      style={{
                        padding: '4px 6px',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px',
                        fontSize: '12px',
                        width: '50px'
                      }}
                    />
                  ) : (
                    <span 
                      onClick={() => setEditingRow(row.id)}
                      style={{ cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      {row.tsLevel}
                    </span>
                  )}
                </td>
                <td style={{ padding: '8px' }}>
                  {editingRow === row.id ? (
                    <select
                      value={row.serverSpeed}
                      onChange={(e) => handleRowUpdate(row.id, 'serverSpeed', parseFloat(e.target.value))}
                      style={{
                        padding: '4px 6px',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px',
                        fontSize: '12px',
                        minWidth: '60px'
                      }}
                    >
                      <option value={1}>1x</option>
                      <option value={2}>2x</option>
                      <option value={3}>3x</option>
                      <option value={5}>5x</option>
                      <option value={10}>10x</option>
                    </select>
                  ) : (
                    <span 
                      onClick={() => setEditingRow(row.id)}
                      style={{ cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      {row.serverSpeed}x
                    </span>
                  )}
                </td>
                <td style={{ padding: '8px' }}>
                  {editingRow === row.id ? (
                    <select
                      value={row.ruleset}
                      onChange={(e) => handleRowUpdate(row.id, 'ruleset', e.target.value)}
                      style={{
                        padding: '4px 6px',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px',
                        fontSize: '12px',
                        minWidth: '80px'
                      }}
                    >
                      <option value="KINGDOMS">Kingdoms</option>
                      <option value="LEGENDS">Legends</option>
                    </select>
                  ) : (
                    <span 
                      onClick={() => setEditingRow(row.id)}
                      style={{ cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      {row.ruleset}
                    </span>
                  )}
                </td>
                <td style={{ padding: '8px' }}>{formatFlightTime(row.flightMs)}</td>
                <td style={{ padding: '8px' }}>{formatDateTime(row.sendAt)}</td>
                <td style={{ padding: '8px' }}>
                  {editingRow === row.id ? (
                    <input
                      type="text"
                      value={row.note || ''}
                      onChange={(e) => handleRowUpdate(row.id, 'note', e.target.value)}
                      placeholder="Note"
                      style={{
                        padding: '4px 6px',
                        border: '1px solid #d1d5db',
                        borderRadius: '4px',
                        fontSize: '12px',
                        minWidth: '100px'
                      }}
                    />
                  ) : (
                    <span 
                      onClick={() => setEditingRow(row.id)}
                      style={{ cursor: 'pointer', textDecoration: 'underline' }}
                    >
                      {row.note || 'Add note'}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editingRow && (
        <div style={{ marginTop: '12px', textAlign: 'right' }}>
          <button
            onClick={() => setEditingRow(null)}
            className="btn btn-secondary"
            style={{ padding: '6px 12px', fontSize: '12px' }}
          >
            Done Editing
          </button>
        </div>
      )}
    </div>
  )
}
