import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { TransactionService } from './transaction.service.js';
import { DepositInput } from './dto/deposit-input.js';
import { WithdrawInput } from './dto/withdraw-input.js';
import { TransferInput } from './dto/transfer-input.js';
import { TransactionModel } from './models/transaction.model.js';

@Resolver('Transaction')
export class TransactionResolver {
  constructor(private readonly transactionService: TransactionService) {}

  @Mutation(() => TransactionModel)
  deposit(@Args('input') input: DepositInput) {
    return this.transactionService.deposit(input);
  }

  @Mutation(() => TransactionModel)
  withdraw(@Args('input') input: WithdrawInput) {
    return this.transactionService.withdraw(input);
  }

  @Mutation(() => TransactionModel)
  transfer(@Args('input') input: TransferInput) {
    return this.transactionService.transfer(input);
  }
}
