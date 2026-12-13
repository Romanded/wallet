import 'dotenv/config';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:5432/postgres' }),
});

async function main() {
  // ...вставки
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"transactions"', 'id'), (SELECT COALESCE(MAX(id),0) FROM "transactions"))`,
  );
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"accounts"', 'id'), (SELECT COALESCE(MAX(id),0) FROM "accounts"))`,
  );
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"users"', 'id'), (SELECT COALESCE(MAX(id),0) FROM "users"))`,
  );
}

main()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
