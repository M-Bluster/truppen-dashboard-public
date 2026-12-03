'use client'
import { useState } from 'react'
import AttackersManager from './AttackersManager'
import TargetsManager from './TargetsManager'

interface NewOperationModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  operationType: 'ATTACK' | 'DEFEND'
}

export default function NewOperationModal({ isOpen, onClose, onSuccess, operationType }: NewOperationModalProps) {
  const [step, setStep] = useState(1)
  const [selectedVillageIds, setSelectedVillageIds] = useState<string[]>([])
  const [selectedTargetIds, setSelectedTargetIds] = useState<string[]>([])
  const [operationName, setOperationName] = useState('')
  const [arriveAt, setArriveAt] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  const handleNext = () => {
    if (step === 1 && selectedVillageIds.length === 0) {
      alert('Please select at least one attacker')
      return
    }
    if (step === 2 && selectedTargetIds.length === 0) {
      alert('Please select at least one target')
      return
    }
    setStep(step + 1)
  }

  const handleBack = () => {
    setStep(step - 1)
  }

  const handleSubmit = async () => {
    if (!operationName.trim()) {
      alert('Please enter an operation name')
      return
    }
    if (!arriveAt) {
      alert('Please select arrival time')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/admin/operations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: operationType,
          name: operationName,
          arriveAt: new Date(arriveAt).toISOString(),
          attackerVillageIds: selectedVillageIds,
          targetIds: selectedTargetIds
        })
      })

      if (res.ok) {
        onSuccess()
        onClose()
        // Reset form
        setStep(1)
        setSelectedVillageIds([])
        setSelectedTargetIds([])
        setOperationName('')
        setArriveAt('')
      } else {
        alert('Failed to create operation')
      }
    } catch (error) {
      alert('Failed to create operation')
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    onClose()
    setStep(1)
    setSelectedVillageIds([])
    setSelectedTargetIds([])
    setOperationName('')
    setArriveAt('')
  }

  return (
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
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '24px',
        maxWidth: '800px',
        width: '90%',
        maxHeight: '90vh',
        overflow: 'auto',
        border: '1px solid #e5e7eb'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '20px', fontWeight: '700' }}>
            New {operationType === 'ATTACK' ? '⚔️ Attack' : '🛡️ Defend'} Operation
          </h2>
          <button
            onClick={handleClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#6b7280'
            }}
          >
            ×
          </button>
        </div>

        {/* Step indicator */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
          {[1, 2, 3].map((stepNum) => (
            <div
              key={stepNum}
              style={{
                flex: 1,
                height: '4px',
                backgroundColor: step >= stepNum ? '#3b82f6' : '#e5e7eb',
                borderRadius: '2px'
              }}
            />
          ))}
        </div>

        {/* Step content */}
        {step === 1 && (
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Step 1: Select Attackers</h3>
            <AttackersManager
              selectedVillageIds={selectedVillageIds}
              onSelectionChange={setSelectedVillageIds}
            />
          </div>
        )}

        {step === 2 && (
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Step 2: Select Targets</h3>
            <TargetsManager
              selectedTargetIds={selectedTargetIds}
              onSelectionChange={setSelectedTargetIds}
            />
          </div>
        )}

        {step === 3 && (
          <div>
            <h3 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '16px' }}>Step 3: Operation Details</h3>
            <div style={{ display: 'grid', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '4px' }}>
                  Operation Name
                </label>
                <input
                  type="text"
                  value={operationName}
                  onChange={(e) => setOperationName(e.target.value)}
                  placeholder="Enter operation name"
                  className="input"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '4px' }}>
                  Arrival Time
                </label>
                <input
                  type="datetime-local"
                  value={arriveAt}
                  onChange={(e) => setArriveAt(e.target.value)}
                  className="input"
                />
              </div>
            </div>
          </div>
        )}

        {/* Navigation buttons */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px' }}>
          <div>
            {step > 1 && (
              <button onClick={handleBack} className="btn btn-secondary">
                ← Back
              </button>
            )}
          </div>
          <div>
            {step < 3 ? (
              <button onClick={handleNext} className="btn btn-primary">
                Next →
              </button>
            ) : (
              <button 
                onClick={handleSubmit} 
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Create Operation'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
