'use client'
import { useState } from 'react'
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(r => r.json())

interface Village {
  id: string
  name: string
  x: number
  y: number
  player: {
    name: string
    tribe: string
  }
}

interface AttackersManagerProps {
  selectedVillageIds: string[]
  onSelectionChange: (villageIds: string[]) => void
}

export default function AttackersManager({ selectedVillageIds, onSelectionChange }: AttackersManagerProps) {
  const { data } = useSWR('/api/admin/villages', fetcher)
  const villages: Village[] = data?.villages || []

  const handleVillageToggle = (villageId: string) => {
    if (selectedVillageIds.includes(villageId)) {
      onSelectionChange(selectedVillageIds.filter(id => id !== villageId))
    } else {
      onSelectionChange([...selectedVillageIds, villageId])
    }
  }

  const selectedVillages = villages.filter(v => selectedVillageIds.includes(v.id))

  return (
    <div className="card">
      <h3 className="section-title">Attackers ({selectedVillageIds.length} selected)</h3>
      
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'grid', gap: '8px' }}>
          {villages.map(village => (
            <label key={village.id} style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '8px',
              padding: '8px',
              borderRadius: '6px',
              border: '1px solid #e5e7eb',
              cursor: 'pointer',
              backgroundColor: selectedVillageIds.includes(village.id) ? '#f0f9ff' : 'white'
            }}>
              <input
                type="checkbox"
                checked={selectedVillageIds.includes(village.id)}
                onChange={() => handleVillageToggle(village.id)}
                style={{ margin: 0 }}
              />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: '600' }}>
                  {village.player.name} 
                  <span className={`badge badge-${village.player.tribe}`} style={{ marginLeft: '8px' }}>
                    {village.player.tribe}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#6b7280' }}>
                  {village.name} [{village.x}|{village.y}]
                </div>
              </div>
            </label>
          ))}
        </div>
      </div>

      {selectedVillages.length > 0 && (
        <div>
          <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '8px' }}>Selected Attackers:</h4>
          <div style={{ display: 'grid', gap: '4px' }}>
            {selectedVillages.map(village => (
              <div key={village.id} style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '6px 8px',
                backgroundColor: '#f3f4f6',
                borderRadius: '4px',
                fontSize: '12px'
              }}>
                <span>
                  {village.player.name} - {village.name} [{village.x}|{village.y}]
                </span>
                <button
                  onClick={() => handleVillageToggle(village.id)}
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
