import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { TransactionService } from './transaction.service.js';
import { BankNotificationDto } from './dto/bank-notification.dto.js';

@Controller('webhooks/payment')
export class PaymentWebhookController {
  constructor(private readonly transactionService: TransactionService) {}

  @Post('bank')
  @HttpCode(HttpStatus.OK)
  async handleBankNotification(@Body() body: BankNotificationDto) {

    const existing = await this.transactionService.findChild(body.parent_id);
    if (existing) {
      return { status: 'already_processed' };
    }

    try {
      const outcome = await this.transactionService.finalizeTransaction(
        body.parent_id,
        body.status,
        body.external_ref,
      );
      return { status: 'processed', id: outcome.id };
    } catch (e) {
      return { status: 'error', note: 'will retry later' };
    }
  }
}
