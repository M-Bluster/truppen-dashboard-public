'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export default function AdminNav() {
  const pathname = usePathname()
  
  return (
    <nav style={{
      display: 'flex',
      gap: '2px',
      background: '#f3f4f6',
      padding: '4px',
      borderRadius: '12px',
      marginBottom: '24px',
      border: '1px solid #e5e7eb'
    }}>
      <Link 
        href="/admin"
        style={{
          padding: '10px 16px',
          borderRadius: '8px',
          textDecoration: 'none',
          fontSize: '14px',
          fontWeight: '600',
          transition: 'all 0.2s ease',
          ...(pathname === '/admin' ? {
            background: '#ffffff',
            color: '#111827',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #d1d5db'
          } : {
            background: 'transparent',
            color: '#6b7280'
          })
        }}
      >
        📊 Dashboard
      </Link>
      <Link 
        href="/admin/players"
        style={{
          padding: '10px 16px',
          borderRadius: '8px',
          textDecoration: 'none',
          fontSize: '14px',
          fontWeight: '600',
          transition: 'all 0.2s ease',
          ...(pathname === '/admin/players' ? {
            background: '#ffffff',
            color: '#111827',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #d1d5db'
          } : {
            background: 'transparent',
            color: '#6b7280'
          })
        }}
      >
        👥 Players
      </Link>
      <Link 
        href="/admin/ops/attack"
        style={{
          padding: '10px 16px',
          borderRadius: '8px',
          textDecoration: 'none',
          fontSize: '14px',
          fontWeight: '600',
          transition: 'all 0.2s ease',
          ...(pathname === '/admin/ops/attack' ? {
            background: '#ffffff',
            color: '#111827',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #d1d5db'
          } : {
            background: 'transparent',
            color: '#6b7280'
          })
        }}
      >
        ⚔️ Attack Ops
      </Link>
      <Link 
        href="/admin/ops/defend"
        style={{
          padding: '10px 16px',
          borderRadius: '8px',
          textDecoration: 'none',
          fontSize: '14px',
          fontWeight: '600',
          transition: 'all 0.2s ease',
          ...(pathname === '/admin/ops/defend' ? {
            background: '#ffffff',
            color: '#111827',
            boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
            border: '1px solid #d1d5db'
          } : {
            background: 'transparent',
            color: '#6b7280'
          })
        }}
      >
        🛡️ Defend Ops
      </Link>
    </nav>
  )
}
