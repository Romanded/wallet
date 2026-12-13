import { PrismaClient } from '@prisma/client/extension';

const prisma = new PrismaClient();

async function main() {
}

main()
  .then(() => prisma.$executeRawUnsafe(`
    SELECT setval(
      pg_get_serial_sequence('"transactions"', 'id'),
      (SELECT COALESCE(MAX(id), 0) FROM "transactions")
    );
  `))
  .then(() => prisma.$executeRawUnsafe(`
    SELECT setval(
      pg_get_serial_sequence('"accounts"', 'id'),
      (SELECT COALESCE(MAX(id), 0) FROM "accounts")
    );
  `))
  .then(() => prisma.$executeRawUnsafe(`
    SELECT setval(
      pg_get_serial_sequence('"users"', 'id'),
      (SELECT COALESCE(MAX(id), 0) FROM "users")
    );
  `))
  .then(() => prisma.$disconnect());
