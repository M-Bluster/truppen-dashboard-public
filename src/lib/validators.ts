import { z } from 'zod'

export const adminLoginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
})

export const playerLoginSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  key: z.string().min(1, 'Key is required'),
})

export const createPlayerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  tribe: z.enum(['ROMANS', 'TEUTONS', 'GAULS']).nullable().optional(),
})

export const updatePlayerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50).optional(),
  tribe: z.enum(['ROMANS', 'TEUTONS', 'GAULS']).nullable().optional(),
  troops: z.record(z.string(), z.number().int().nonnegative()).optional(),
  troopLevels: z.record(z.string(), z.number().int().min(0).max(20)).optional(),
})

const coordinates = { x: z.number().int(), y: z.number().int() }
const villageFields = z.strictObject({
  ...coordinates,
  name: z.string().min(1),
  troops: z.record(z.string(), z.number().int().nonnegative()),
})

export const createVillageSchema = villageFields.partial({ name: true, troops: true }).extend({
  playerId: z.string().min(1),
})
export const updateVillageSchema = villageFields.partial()

export const createTargetSchema = z.strictObject({
  ...coordinates,
  name: z.string().min(1),
  note: z.string().nullable().optional(),
})
export const updateTargetSchema = createTargetSchema.partial()
