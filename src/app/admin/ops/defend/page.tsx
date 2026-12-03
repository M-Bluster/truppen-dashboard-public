'use client'
import { useState } from 'react'
import useSWR from 'swr'
import LogoutButton from '@/components/LogoutButton'
import AdminNav from '@/components/AdminNav'
import NewOperationModal from '@/components/ops/NewOperationModal'
import OperationCard from '@/components/ops/OperationCard'

const fetcher = (url: string) => fetch(url).then(r => r.json())

export default function DefendOperations() {
  const { data, mutate } = useSWR('/api/admin/operations', fetcher)
  const [showNewModal, setShowNewModal] = useState(false)
  
  const operations = data?.operations || []
  const defendOperations = operations.filter((op: any) => op.type === 'DEFEND')

  const handleDeleteOperation = async (operationId: string) => {
    if (!confirm('Delete this operation?')) return
    
    const res = await fetch(`/api/admin/operations/${operationId}`, {
      method: 'DELETE'
    })
    
    if (res.ok) {
      mutate()
    } else {
      alert('Failed to delete operation')
    }
  }

  return (
    <main className="page page-admin-ops container-like">
      <div style={{position: 'relative', marginBottom: '24px'}}>
        <h2 style={{fontSize:'20px',fontWeight:700}}>🛡️ Defend Operations</h2>
        <div style={{position: 'absolute', top: 0, right: 0}}>
          <LogoutButton target="admin" />
        </div>
      </div>

      <AdminNav />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <p style={{ color: '#6b7280', fontSize: '14px' }}>
            Manage defend operations and coordinate multi-village defenses
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowNewModal(true)}
          style={{ padding: '12px 20px', fontSize: '16px' }}
        >
          ➕ New Defend Operation
        </button>
      </div>

      {defendOperations.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '48px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '8px' }}>No Defend Operations</h3>
          <p style={{ color: '#6b7280', marginBottom: '16px' }}>
            Create your first defend operation to coordinate multi-village defenses
          </p>
          <button
            className="btn btn-primary"
            onClick={() => setShowNewModal(true)}
          >
            Create Defend Operation
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '24px' }}>
          {defendOperations.map((operation: any) => (
            <div key={operation.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '18px', fontWeight: '600' }}>
                    {operation.name}
                  </h3>
                  <div style={{ fontSize: '12px', color: '#6b7280' }}>
                    Arrival: {new Date(operation.arriveAt).toLocaleString()}
                  </div>
                </div>
                <button
                  className="btn btn-danger"
                  onClick={() => handleDeleteOperation(operation.id)}
                  style={{ padding: '6px 12px', fontSize: '12px' }}
                >
                  🗑️ Delete
                </button>
              </div>

              <div style={{ display: 'grid', gap: '16px' }}>
                {operation.assignments.map((assignment: any) => (
                  <OperationCard key={assignment.id} assignment={assignment} operationId={operation.id} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <NewOperationModal
        isOpen={showNewModal}
        onClose={() => setShowNewModal(false)}
        onSuccess={() => mutate()}
        operationType="DEFEND"
      />
    </main>
  )
}
