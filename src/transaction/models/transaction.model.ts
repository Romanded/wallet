import { ObjectType, Field, Int } from '@nestjs/graphql';
import { DecimalScalar } from '../../shared/scalars/decimal.scalar.js';
import { Prisma, TransactionStatus } from '../../generated/prisma/client.js';

@ObjectType()
export class TransactionModel {
  @Field(() => Int)
  id!: number;

  @Field(() => Int, { nullable: true })
  accountFromId!: number | null;

  @Field(() => Int, { nullable: true })
  accountToId!: number | null;

  @Field(() => DecimalScalar)
  amount!: Prisma.Decimal;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => Int, { nullable: true })
  parentId!: number | null;
}
