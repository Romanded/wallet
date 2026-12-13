import { Field, GraphQLISODateTime, ID, ObjectType, registerEnumType } from '@nestjs/graphql';
import { TransactionStatus } from '../../generated/prisma/enums.js';
import { DecimalScalar } from '../../shared/scalars/decimal.scalar.js';
import { Prisma } from '../../generated/prisma/client.js';

registerEnumType(TransactionStatus, {
  name: 'TransactionStatus',
});

@ObjectType()
export class UserAccountTransactionModel {
  @Field(() => DecimalScalar)
  amount!: Prisma.Decimal;

  @Field(() => TransactionStatus)
  status!: TransactionStatus;

  @Field(() => GraphQLISODateTime)
  createdAt!: Date;

  @Field(() => ID, { nullable: true })
  accountFromId!: number | null;

  @Field(() => ID, { nullable: true })
  accountToId!: number | null;
}
