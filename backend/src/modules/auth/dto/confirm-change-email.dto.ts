import { IsNotEmpty, IsString } from 'class-validator';

export class ConfirmChangeEmailDto {
  @IsNotEmpty()
  @IsString()
  token: string;
}
