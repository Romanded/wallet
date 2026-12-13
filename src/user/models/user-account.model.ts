import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserAccountTransactionModel } from './user-account-transaction.model.js';
import { Prisma } from '../../generated/prisma/client.js';
import { DecimalScalar } from '../../shared/scalars/decimal.scalar.js';

@ObjectType()
export class UserAccountModel {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  currency!: string;

  @Field(() => DecimalScalar)
  balance!: Prisma.Decimal;

  @Field(() => DecimalScalar)
  available!: Prisma.Decimal;

  @Field(() => [UserAccountTransactionModel])
  transactions!: UserAccountTransactionModel[];
}
