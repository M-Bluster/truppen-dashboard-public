export type Ruleset = 'KINGDOMS'|'LEGENDS'

// torus distance with wrap-around
export function travianDistance(a:{x:number,y:number}, b:{x:number,y:number}, worldSize=801) {
  const dxRaw = Math.abs(a.x - b.x)
  const dyRaw = Math.abs(a.y - b.y)
  const dx = Math.min(dxRaw, worldSize - dxRaw)
  const dy = Math.min(dyRaw, worldSize - dyRaw)
  return Math.hypot(dx, dy)
}

/**
 * distance: fields
 * unitSpeedFph: fields per hour (already multiplied by server speed)
 * tsLevel bonus starts after 20 fields.
 * Legends: +20% per level; Kingdoms: +10% per level (beyond 20 fields).
 */
export function travelHours(distance:number, unitSpeedFph:number, tsLevel:number, ruleset:Ruleset) {
  const distanceBeforeBonus = Math.min(20, distance)
  const distanceWithBonus = Math.max(0, distance - 20)
  const tsBonus = (ruleset === 'KINGDOMS' ? 0.10 : 0.20) * tsLevel
  const baseSpeed = unitSpeedFph
  const boostedSpeed = unitSpeedFph * (1 + tsBonus)
  return (distanceBeforeBonus / baseSpeed) + (distanceWithBonus / boostedSpeed)
}

export function msFromHours(h:number){ 
  return Math.round(h * 3600_000) 
}
