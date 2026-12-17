import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  Validate,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from 'class-validator';

const MYSQL_TEXT_MAX_BYTES = 65535;

@ValidatorConstraint({ name: 'fitsMysqlText' })
class FitsMysqlTextConstraint implements ValidatorConstraintInterface {
  validate(value: unknown): boolean {
    return typeof value === 'string' && Buffer.byteLength(value, 'utf8') <= MYSQL_TEXT_MAX_BYTES;
  }

  defaultMessage(): string {
    return `usage must not exceed ${MYSQL_TEXT_MAX_BYTES} bytes in UTF-8`;
  }
}

export class CreatePrescriptionItemDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(255)
  medicineName: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @MaxLength(100)
  dosage: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  @Validate(FitsMysqlTextConstraint)
  usage: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  duration?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  quantity?: number | null;
}
