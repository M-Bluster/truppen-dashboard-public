require('dotenv/config')
const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})

async function main() {
  // Create some test players
  const players = [
    {
      name: 'TestPlayer1',
      nameLower: 'testplayer1',
      tribe: 'ROMANS',
      keyHash: 'test-hash-1',
      troops: { infantry: 100, cavalry: 50 },
      totalTroops: 150
    },
    {
      name: 'TestPlayer2',
      nameLower: 'testplayer2',
      tribe: 'TEUTONS',
      keyHash: 'test-hash-2',
      troops: { infantry: 200, cavalry: 75 },
      totalTroops: 275
    },
    {
      name: 'TestPlayer3',
      nameLower: 'testplayer3',
      tribe: 'GAULS',
      keyHash: 'test-hash-3',
      troops: { infantry: 150, cavalry: 100 },
      totalTroops: 250
    },
    {
      name: 'TestPlayer4',
      nameLower: 'testplayer4',
      tribe: null,
      keyHash: 'test-hash-4',
      troops: { infantry: 50, cavalry: 25 },
      totalTroops: 75
    }
  ]

  for (const player of players) {
    await prisma.player.upsert({
      where: { nameLower: player.nameLower },
      update: player,
      create: player
    })
  }

  console.log('Seed data created successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

