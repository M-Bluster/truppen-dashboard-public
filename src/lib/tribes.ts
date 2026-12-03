export type Tribe = 'ROMANS' | 'TEUTONS' | 'GAULS'

export const TRIBES: Tribe[] = ['ROMANS', 'TEUTONS', 'GAULS']

export const TRIBE_UNITS: Record<Tribe, readonly string[]> = {
  ROMANS: [
    'Legionnaire','Praetorian','Imperian','Equites Legati','Equites Imperatoris','Equites Caesaris','Battering Ram','Fire Catapult','Senator','Settler'
  ],
  TEUTONS: [
    'Clubswinger','Spearfighter','Axefighter','Scout','Paladin','Teutonic Knight','Ram','Catapult','Chief','Settler'
  ],
  GAULS: [
    'Phalanx','Swordsman','Pathfinder','Theutates Thunder','Druidrider','Haeduan','Ram Gauls','Trebuchet','Chieftain','Settler'
  ],
} as const

export function emptyTroops(tribe: Tribe) {
  return Object.fromEntries(TRIBE_UNITS[tribe].map(u => [u, 0])) as Record<string, number>
}

export function sanitizeTroops(tribe: Tribe, input: unknown) {
  const base = emptyTroops(tribe)
  if (!input || typeof input !== 'object') return base
  const out: Record<string, number> = {}
  for (const unit of TRIBE_UNITS[tribe]) {
    const raw = (input as any)[unit]
    const n = Number(raw)
    out[unit] = Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0
  }
  return out
}

export function sumTroops(obj: Record<string, number>): number {
  return Object.values(obj).reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0)
}

// Travian: Kingdoms (Smithy) unit stat formula
export function calculateLeveledStat(base: number, supply: number, smithyLevel: number): number {
  const a = Math.pow(1.007, smithyLevel)
  return base * a + supply * (300/7) * (a - 1)
}

// Get default troop levels (20 for all troops)
export function getDefaultTroopLevels(tribe: Tribe): Record<string, number> {
  return Object.fromEntries(TRIBE_UNITS[tribe].map(unit => [unit, 20]))
}

// Calculate leveled stats for a troop
export function getTroopStats(tribe: Tribe, unitName: string, level: number = 20) {
  const baseStats: Record<Tribe, Record<string, { atk: number; iDef: number; cDef: number; supply: number }>> = {
    ROMANS: {
      'Legionnaire': { atk: 40, iDef: 35, cDef: 50, supply: 1 },
      'Praetorian': { atk: 30, iDef: 65, cDef: 35, supply: 1 },
      'Imperian': { atk: 70, iDef: 40, cDef: 25, supply: 1 },
      'Equites Legati': { atk: 0, iDef: 20, cDef: 10, supply: 2 },
      'Equites Imperatoris': { atk: 120, iDef: 65, cDef: 50, supply: 3 },
      'Equites Caesaris': { atk: 180, iDef: 80, cDef: 105, supply: 4 },
      'Battering Ram': { atk: 60, iDef: 30, cDef: 75, supply: 3 },
      'Fire Catapult': { atk: 75, iDef: 60, cDef: 10, supply: 6 },
      'Senator': { atk: 50, iDef: 40, cDef: 30, supply: 5 },
      'Settler': { atk: 0, iDef: 80, cDef: 80, supply: 1 }
    },
    TEUTONS: {
      'Clubswinger': { atk: 40, iDef: 20, cDef: 5, supply: 1 },
      'Spearfighter': { atk: 10, iDef: 35, cDef: 60, supply: 1 },
      'Axefighter': { atk: 60, iDef: 30, cDef: 30, supply: 1 },
      'Scout': { atk: 0, iDef: 10, cDef: 5, supply: 1 },
      'Paladin': { atk: 55, iDef: 100, cDef: 40, supply: 2 },
      'Teutonic Knight': { atk: 150, iDef: 50, cDef: 75, supply: 3 },
      'Ram': { atk: 65, iDef: 30, cDef: 80, supply: 3 },
      'Catapult': { atk: 50, iDef: 60, cDef: 10, supply: 6 },
      'Chief': { atk: 40, iDef: 60, cDef: 40, supply: 4 },
      'Settler': { atk: 10, iDef: 80, cDef: 80, supply: 1 }
    },
    GAULS: {
      'Phalanx': { atk: 15, iDef: 40, cDef: 50, supply: 1 },
      'Swordsman': { atk: 65, iDef: 35, cDef: 20, supply: 1 },
      'Pathfinder': { atk: 0, iDef: 20, cDef: 10, supply: 2 },
      'Theutates Thunder': { atk: 90, iDef: 25, cDef: 40, supply: 2 },
      'Druidrider': { atk: 45, iDef: 115, cDef: 55, supply: 2 },
      'Haeduan': { atk: 140, iDef: 60, cDef: 165, supply: 3 },
      'Ram Gauls': { atk: 50, iDef: 30, cDef: 105, supply: 3 },
      'Trebuchet': { atk: 70, iDef: 45, cDef: 10, supply: 6 },
      'Chieftain': { atk: 40, iDef: 50, cDef: 50, supply: 4 },
      'Settler': { atk: 0, iDef: 80, cDef: 80, supply: 1 }
    }
  }

  const tribeStats = baseStats[tribe]
  if (!tribeStats) return { atk: 0, iDef: 0, cDef: 0 }
  
  const unitStats = tribeStats[unitName]
  if (!unitStats) return { atk: 0, iDef: 0, cDef: 0 }

  return {
    atk: Math.round(calculateLeveledStat(unitStats.atk, unitStats.supply, level) * 10) / 10,
    iDef: Math.round(calculateLeveledStat(unitStats.iDef, unitStats.supply, level) * 10) / 10,
    cDef: Math.round(calculateLeveledStat(unitStats.cDef, unitStats.supply, level) * 10) / 10
  }
}

