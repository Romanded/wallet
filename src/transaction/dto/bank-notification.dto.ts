export class BankNotificationDto {
  parent_id!: number;
  status!: 'COMPLETED' | 'FAILED';
  external_ref!: string;
}
