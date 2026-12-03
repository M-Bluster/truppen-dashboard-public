'use client'
import { useState } from 'react'
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(r => r.json())

interface Target {
  id: string
  name: string
  x: number
  y: number
  note?: string
}

interface TargetsManagerProps {
  selectedTargetIds: string[]
  onSelectionChange: (targetIds: string[]) => void
}

export default function TargetsManager({ selectedTargetIds, onSelectionChange }: TargetsManagerProps) {
  const { data, mutate } = useSWR('/api/admin/targets', fetcher)
  const targets: Target[] = data?.targets || []
  const [showAddForm, setShowAddForm] = useState(false)
  const [newTarget, setNewTarget] = useState({ name: '', x: '', y: '', note: '' })

  const handleTargetToggle = (targetId: string) => {
    if (selectedTargetIds.includes(targetId)) {
      onSelectionChange(selectedTargetIds.filter(id => id !== targetId))
    } else {
      onSelectionChange([...selectedTargetIds, targetId])
    }
  }

  const handleAddTarget = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch('/api/admin/targets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newTarget.name,
        x: parseInt(newTarget.x),
        y: parseInt(newTarget.y),
        note: newTarget.note || null
      })
    })
    
    if (res.ok) {
      setNewTarget({ name: '', x: '', y: '', note: '' })
      setShowAddForm(false)
      mutate()
    } else {
      alert('Failed to add target')
    }
  }

  const handleDeleteTarget = async (targetId: string) => {
    if (!confirm('Delete this target?')) return
    
    const res = await fetch(`/api/admin/targets/${targetId}`, {
      method: 'DELETE'
    })
    
    if (res.ok) {
      mutate()
      // Remove from selection if it was selected
      onSelectionChange(selectedTargetIds.filter(id => id !== targetId))
    } else {
      alert('Failed to delete target')
    }
  }

  const selectedTargets = targets.filter(t => selectedTargetIds.includes(t.id))

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h3 className="section-title">Targets ({selectedTargetIds.length} selected)</h3>
        <button
          className="btn btn-primary"
          onClick={() => setShowAddForm(!showAddForm)}
          style={{ padding: '6px 12px', fontSize: '12px' }}
        >
          {showAddForm ? 'Cancel' : '+ Add Target'}
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddTarget} style={{ 
          marginBottom: '16px', 
          padding: '12px', 
          backgroundColor: '#f9fafb', 
          borderRadius: '6px',
          border: '1px solid #e5e7eb'
        }}>
          <div style={{ display: 'grid', gap: '8px' }}>
            <input
              type="text"
              placeholder="Target name"
              value={newTarget.name}
              onChange={(e) => setNewTarget({ ...newTarget, name: e.target.value })}
              className="input"
              required
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <input
                type="number"
                placeholder="X coordinate"
                value={newTarget.x}
                onChange={(e) => setNewTarget({ ...newTarget, x: e.target.value })}
                className="input"
                required
              />
              <input
                type="number"
                placeholder="Y coordinate"
                value={newTarget.y}
                onChange={(e) => setNewTarget({ ...newTarget, y: e.target.value })}
                className="input"
                required
              />
            </div>
            <input
              type="text"
              placeholder="Note (optional)"
              value={newTarget.note}
              onChange={(e) => setNewTarget({ ...newTarget, note: e.target.value })}
              className="input"
            />
            <button type="submit" className="btn btn-primary" style={{ padding: '6px 12px', fontSize: '12px' }}>
              Add Target
            </button>
          </div>
        </form>
      )}

      <div style={{ display: 'grid', gap: '8px' }}>
        {targets.map(target => (
          <div key={target.id} style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: '8px',
            padding: '8px',
            borderRadius: '6px',
            border: '1px solid #e5e7eb',
            backgroundColor: selectedTargetIds.includes(target.id) ? '#f0f9ff' : 'white'
          }}>
            <input
              type="checkbox"
              checked={selectedTargetIds.includes(target.id)}
              onChange={() => handleTargetToggle(target.id)}
              style={{ margin: 0 }}
            />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: '600' }}>
                {target.name} [{target.x}|{target.y}]
              </div>
              {target.note && (
                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                  {target.note}
                </div>
              )}
            </div>
            <button
              onClick={() => handleDeleteTarget(target.id)}
              className="btn btn-danger"
              style={{ padding: '4px 8px', fontSize: '10px' }}
            >
              🗑️
            </button>
          </div>
        ))}
      </div>

      {selectedTargets.length > 0 && (
        <div style={{ marginTop: '16px' }}>
          <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>Selected Targets:</h4>
          <div style={{ display: 'grid', gap: '4px' }}>
            {selectedTargets.map(target => (
              <div key={target.id} style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 8px',
                backgroundColor: '#f3f4f6',
                borderRadius: '4px',
                fontSize: '12px'
              }}>
                <span>
                  {target.name} [{target.x}|{target.y}]
                </span>
                <button
                  onClick={() => handleTargetToggle(target.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#ef4444',
                    cursor: 'pointer',
                    fontSize: '12px'
                  }}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
