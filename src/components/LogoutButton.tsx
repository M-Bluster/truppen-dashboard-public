'use client'

export default function LogoutButton({ target }: { target: 'admin' | 'player' }) {
  return (
    <button
      className="btn btn-secondary"
      style={{
        padding: '8px 12px',
        fontSize: '14px',
        fontWeight: '600',
        borderRadius: '8px',
        border: '1px solid #d1d5db',
        background: '#f9fafb',
        color: '#374151',
        transition: 'all 0.2s ease',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px'
      }}
      onClick={async()=>{ 
        await fetch(`/api/${target}/login`, { method: 'DELETE' }); 
        location.href = target === 'admin' ? '/manager' : '/login'
      }}
    >
      <span style={{fontSize: '16px'}}>🚪</span>
      Logout
    </button>
  )
}

