import { Field, Int, ObjectType } from '@nestjs/graphql';
import { UserAccountModel } from './user-account.model.js';
import { UserMonthlyStatsModel } from './user-monthly-stats.model.js';

@ObjectType()
export class UserModel {
  @Field(() => Int)
  id!: number;

  @Field(() => String)
  name!: string;

  @Field(() => [UserAccountModel])
  accounts!: UserAccountModel[];

  @Field(() => [UserMonthlyStatsModel])
  monthlyStats!: UserMonthlyStatsModel[];
}
