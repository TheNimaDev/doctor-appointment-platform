import { IsNotEmpty, IsNumber, IsOptional, IsString, Max, Matches, MaxLength, Min } from 'class-validator';

export class CreateDoctorDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(50)
  medicalCode: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bio?: string | null;

  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  @Max(100)
  experienceYears: number;

  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  @Matches(/^0*[0-9]{1,8}(?:\.[0-9]{1,2})?$/, {
    message: 'consultationFee must be a non-negative decimal with up to 8 integer digits and 2 decimal places',
  })
  consultationFee: string;
}
