'use client'
import { iconPaths } from '@/lib/icons'

import { TRIBE_UNITS } from '@/lib/tribes'

interface TroopDisplayProps {
  troops: Record<string, number>
  tribe: 'ROMANS' | 'TEUTONS' | 'GAULS'
  showZeros?: boolean
}

export default function TroopDisplay({ troops, tribe, showZeros = false }: TroopDisplayProps) {
  const units = TRIBE_UNITS[tribe]
  

  return (
    <div className="flex flex-wrap gap-2">
      {units.map(unit => {
        const count = troops[unit] || 0
        if (!showZeros && count === 0) return null
        
        
        return (
          <div 
            key={unit} 
            className="flex items-center gap-1 bg-gray-100 rounded px-2 py-1 relative group"
            title={unit}
          >
            <img 
              src={iconPaths[unit]} 
              alt={unit}
              className="w-6 h-6 object-contain"
              onError={(e) => {
                // Fallback to text if image fails to load
                const target = e.target as HTMLImageElement
                target.style.display = 'none'
                const parent = target.parentElement
                if (parent) {
                  const fallback = document.createElement('span')
                  fallback.textContent = unit.charAt(0)
                  fallback.className = 'w-6 h-6 flex items-center justify-center bg-gray-300 rounded text-xs font-bold'
                  parent.insertBefore(fallback, target)
                }
              }}
            />
            <span className="text-sm font-medium min-w-[2rem] text-center">{count}</span>
            
            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-1 px-2 py-1 bg-gray-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
              {unit}
            </div>
          </div>
        )
      })}
    </div>
  )
}
