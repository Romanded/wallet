import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { exchangeRates } from '../utils/exchange-rates.js';
import { Prisma } from '../generated/prisma/client.js';
import { UserMonthlyStatsModel } from './models/user-monthly-stats.model.js';
import { UserAccountModel } from './models/user-account.model.js';
import { UserModel } from './models/user.model.js';

@Injectable()
export class UserService {
  constructor(private readonly prismaService: PrismaService) {
  }

  async findOne(name: string) {
    const user = await this.prismaService.user.findFirst({
      where: { name },
      select: {
        id: true,
        name: true,
        accounts: {
          select: {
            id: true,
            currency: true,
            outgoing: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                amount: true,
                status: true,
                createdAt: true,
                accountFromId: true,
                accountToId: true,
              },
            },
            incoming: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                amount: true,
                status: true,
                createdAt: true,
                accountFromId: true,
                accountToId: true,
              },
            },
          },
        },
      },
    });

    if (!user) return null;

    const accountIds = user.accounts.map(a => a.id);

    const [balances, monthlyStats] = await Promise.all([
      this.getAccountBalances(accountIds),
      this.getMonthlyStats(user.id),
    ]);

    const balanceById = new Map(balances.map(b => [b.id, b]));

    return {
      id: user.id,
      name: user.name,
      accounts: user.accounts.map(account => ({
        id: account.id,
        currency: account.currency,
        balance: balanceById.get(account.id)?.balance ?? new Prisma.Decimal(0),
        available: balanceById.get(account.id)?.available ?? new Prisma.Decimal(0),
        transactions: [...account.outgoing, ...account.incoming]
          .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      })),
      monthlyStats,
    };
  }

  private async getAccountBalances(accountIds: number[]): Promise<Pick<UserAccountModel, 'id' | 'balance' | 'available'>[]> {
    if (accountIds.length === 0) return [];

    return this.prismaService.$queryRaw(Prisma.sql`
  SELECT
    a.id,
    ROUND(
      COALESCE(SUM(CASE WHEN t.account_to = a.id   AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
      - COALESCE(SUM(CASE WHEN t.account_from = a.id AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
    , 2) AS balance,
    ROUND(
      COALESCE(SUM(CASE WHEN t.account_to = a.id   AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
      - COALESCE(SUM(CASE WHEN t.account_from = a.id AND t.status = 'COMPLETED' THEN t.amount::numeric END), 0)
      - COALESCE(SUM(CASE WHEN t.account_from = a.id AND t.status = 'HELD'      THEN t.amount::numeric END), 0)
    , 2) AS available
  FROM "accounts" a
  LEFT JOIN "transactions" t
    ON t.account_from = a.id OR t.account_to = a.id
  WHERE a.id IN (${Prisma.join(accountIds)})
  GROUP BY a.id
`);
  }

  private async getMonthlyStats(userId: number) {
    const rateRows = Object.entries(exchangeRates).map(
      ([currency, rate]) =>
        Prisma.sql`(${currency}::text, ${new Prisma.Decimal(rate)}::numeric)`,
    );

    return this.prismaService.$queryRaw<UserMonthlyStatsModel[]>(Prisma.sql`
      WITH rates(currency, rate) AS (VALUES ${Prisma.join(rateRows)}),
      own AS (
        SELECT a.id, a.currency
        FROM "accounts" a
        WHERE a."user_id" = ${userId}
      ),
      tx AS (
        SELECT
          to_char(date_trunc('month', t."created_at"), 'YYYY-MM') AS month,
          CASE
            WHEN dst.id IS NOT NULL AND src.id IS NULL THEN 'IN'
            WHEN src.id IS NOT NULL AND dst.id IS NULL THEN 'OUT'
          END AS direction,
          t.amount * COALESCE(
            CASE WHEN dst.id IS NOT NULL THEN rt.rate END,
            CASE WHEN src.id IS NOT NULL THEN rf.rate END
          ) AS amount_base
        FROM "transactions" t
        LEFT JOIN own src ON src.id = t."account_from"
        LEFT JOIN own dst ON dst.id = t."account_to"
        LEFT JOIN rates rf ON rf.currency = src.currency
        LEFT JOIN rates rt ON rt.currency = dst.currency
        WHERE t.status::text = 'COMPLETED'
      )
      SELECT
        month,
        SUM(CASE WHEN direction = 'IN'  THEN amount_base ELSE 0 END) AS income,
        SUM(CASE WHEN direction = 'OUT' THEN amount_base ELSE 0 END) AS expense,
        COUNT(*)::int AS count
      FROM tx
      WHERE direction IS NOT NULL
      GROUP BY month
      ORDER BY month
    `);
  }
}
