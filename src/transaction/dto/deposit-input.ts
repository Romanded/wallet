import { InputType, Int, Field } from '@nestjs/graphql';
import { Prisma } from '../../generated/prisma/client.js';
import { DecimalScalar } from '../../shared/scalars/decimal.scalar.js';

@InputType()
export class DepositInput {
  @Field(() => Int)
  accountId!: number;

  @Field(() => DecimalScalar)
  amount!: Prisma.Decimal;
}
