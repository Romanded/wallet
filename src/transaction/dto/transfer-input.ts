import { InputType, Int, Field } from '@nestjs/graphql';
import { Prisma } from '../../generated/prisma/client.js';
import { DecimalScalar } from '../../shared/scalars/decimal.scalar.js';

@InputType()
export class TransferInput {
  @Field(() => Int)
  accountFromId!: number;

  @Field(() => Int)
  accountToId!: number;

  @Field(() => DecimalScalar)
  amount!: Prisma.Decimal;
}
