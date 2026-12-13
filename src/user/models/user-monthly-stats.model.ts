import { Field, ObjectType } from '@nestjs/graphql';
import { Prisma } from '../../generated/prisma/client.js';
import { DecimalScalar } from '../../shared/scalars/decimal.scalar.js';

@ObjectType()
export class UserMonthlyStatsModel {
  @Field(() => String)
  month!: string;

  @Field(() => DecimalScalar)
  income!: Prisma.Decimal;

  @Field(() => DecimalScalar)
  expense!: Prisma.Decimal;

  @Field(() => Number)
  count!: number;
}
