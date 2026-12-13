import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { GraphQLError } from 'graphql/error/index.js';
import { Prisma, TransactionStatus } from '../generated/prisma/client.js';
import { UserAccountModel } from '../user/models/user-account.model.js';
import { DepositInput } from './dto/deposit-input.js';
import { WithdrawInput } from './dto/withdraw-input.js';
import { TransferInput } from './dto/transfer-input.js';
import { TransactionModel } from './models/transaction.model.js';

@Injectable()
export class TransactionService {
  constructor(
    private readonly prismaService: PrismaService,
  ) {
  }

  private readonly STATUSES = [
    TransactionStatus.COMPLETED,
    TransactionStatus.HELD,
    TransactionStatus.FAILED,
  ];

  async deposit(input: DepositInput): Promise<Prisma.TransactionModel> {
    const amount = this.parseAmount(input.amount);

    return this.prismaService.$transaction(async (tx) => {
      const account = await tx.account.findUnique({ where: { id: input.accountId } });
      if (!account) throw new GraphQLError(`Account ${input.accountId} not found`);

      const status = await this.paymentApi()
        .then(i => this.STATUSES[i]);

      return tx.transaction.create({
        data: {
          accountFromId: null,
          accountToId: account.id,
          amount,
          status,
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  async withdraw(input: WithdrawInput): Promise<Prisma.TransactionModel> {
    const amount = this.parseAmount(input.amount);

    return this.prismaService.$transaction(async (tx) => {
      const account = await tx.account.findUnique({
        where: { id: input.accountId },
        select: { id: true },
      });
      if (!account) throw new GraphQLError(`Account ${input.accountId} not found`);

      const available = await this.getAvailable(tx, account.id);

      const status = await this.paymentApi()
        .then(i => available.greaterThanOrEqualTo(amount) ? this.STATUSES[i] : TransactionStatus.FAILED);

      return tx.transaction.create({
        data: {
          accountFromId: account.id,
          accountToId: null,
          amount,
          status,
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  transfer(input: TransferInput): Promise<Prisma.TransactionModel> {
    const amount = this.parseAmount(input.amount);
    if (input.accountFromId === input.accountToId) {
      throw new GraphQLError('Cannot transfer to the same account');
    }

    return this.prismaService.$transaction(async (tx) => {
      const accounts = await tx.account.findMany({
        where: { id: { in: [input.accountFromId, input.accountToId] } },
        orderBy: { id: 'asc' },
      });
      const accountFrom = accounts.find((a) => a.id === input.accountFromId);
      const accountTo = accounts.find((a) => a.id === input.accountToId);

      if (!accountFrom) throw new GraphQLError(`Account ${input.accountFromId} not found`);
      if (!accountTo) throw new GraphQLError(`Account ${input.accountToId} not found`);

      if (accountFrom.currency !== accountTo.currency) {
        throw new GraphQLError(`Currency mismatch: ${accountFrom.currency}/${accountTo.currency}`);
      }

      const available = await this.getAvailable(tx, accountFrom.id);

      const status = available.greaterThanOrEqualTo(amount) ? TransactionStatus.COMPLETED : TransactionStatus.FAILED;

      return tx.transaction.create({
        data: {
          accountFromId: accountFrom.id,
          accountToId: accountTo.id,
          amount,
          status,
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  findChild(parentId: number): Promise<TransactionModel | null> {
    return this.prismaService.transaction.findFirst({
      where: { parentId },
    });
  }

  finalizeTransaction(
    parentId: number,
    status: 'COMPLETED' | 'FAILED',
    externalRef: string,
  ): Promise<Prisma.TransactionModel> {
    return this.prismaService.$transaction(async (txClient) => {
      const parent = await txClient.transaction.findUnique({
        where: { id: parentId },
        select: {
          accountFromId: true,
          accountToId: true,
          amount: true
        }
      });

      if (!parent) throw new Error(`Parent transaction ${parentId} not found`);

      return txClient.transaction.create({
        data: {
          accountFromId: parent.accountFromId,
          accountToId: parent.accountToId,
          amount: parent.amount,
          status,
          parentId,
          externalRef
        },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  }

  private async getAvailable(
    tx: Prisma.TransactionClient,
    accountId: number,
  ): Promise<Prisma.Decimal> {
    const rows = await tx.$queryRaw<{ available: Prisma.Decimal }[]>`
    SELECT
      COALESCE(SUM(amount) FILTER (WHERE account_to = ${accountId} AND status = 'COMPLETED'), 0)
      - COALESCE(SUM(amount) FILTER (WHERE account_from = ${accountId} AND status = 'COMPLETED'), 0)
      - COALESCE(SUM(amount) FILTER (WHERE account_from = ${accountId} AND status = 'HELD'), 0)
      AS "available"
    FROM "transactions"
    WHERE account_to = ${accountId} OR account_from = ${accountId}
  `;
    return new Prisma.Decimal(rows[0]?.available ?? 0);
  }

  private paymentApi(): Promise<number> {
    return new Promise((resolve) => {
      setTimeout(() => resolve(Math.floor(Math.random() * 3)), 1000);
    });
  }

  private parseAmount(value: Prisma.Decimal): Prisma.Decimal {
    if (!value.greaterThan(0)) {
      throw new GraphQLError('Amount must be greater than zero');
    }
    if ((value.decimalPlaces() ?? 0) > 2) {
      throw new GraphQLError('Amount supports max 2 decimal places');
    }
    if (value.greaterThanOrEqualTo(1e10)) {
      throw new GraphQLError('Amount exceeds the limit of decimal(12,2)');
    }
    return value;
  }
}
