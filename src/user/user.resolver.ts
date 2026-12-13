import { Resolver, Query, Args } from '@nestjs/graphql';
import { UserService } from './user.service.js';
import { UserModel } from './models/user.model.js';

@Resolver('User')
export class UserResolver {
  constructor(private readonly userService: UserService) {}

  @Query(() => UserModel, { name: 'user', nullable: true })
  findOne(@Args('name') name: string) {
    return this.userService.findOne(name);
  }
}
