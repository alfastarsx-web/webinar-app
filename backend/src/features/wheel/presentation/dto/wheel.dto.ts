import {
  IsBoolean,
  IsHexColor,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MaxLength,
  IsISO8601,
} from 'class-validator';

export class CreatePrizeDto {
  @IsString() @MaxLength(120)
  title: string;

  // Maxfiy shart: shu sovrin ochilishi uchun kerakli o'quvchi soni.
  @IsOptional() @IsInt() @Min(0)
  minViewers?: number;

  @IsOptional() @IsInt() @Min(1)
  weight?: number;

  @IsOptional() @IsHexColor()
  color?: string;

  @IsOptional() @IsInt() @Min(1)
  quantityLimit?: number | null;

  @IsOptional() @IsBoolean()
  isActive?: boolean;

  @IsOptional() @IsInt() @Min(0)
  sortOrder?: number;
}

export class UpdatePrizeDto {
  @IsOptional() @IsString() @MaxLength(120)
  title?: string;

  @IsOptional() @IsInt() @Min(0)
  minViewers?: number;

  @IsOptional() @IsInt() @Min(1)
  weight?: number;

  @IsOptional() @IsHexColor()
  color?: string;

  @IsOptional() @IsInt() @Min(1)
  quantityLimit?: number | null;

  @IsOptional() @IsBoolean()
  isActive?: boolean;

  @IsOptional() @IsInt() @Min(0)
  sortOrder?: number;
}

export class WheelConfigDto {
  @IsOptional() @IsBoolean()
  enabled?: boolean;

  // ISO sana yoki null (darhol ochilsin).
  @IsOptional() @IsISO8601()
  opensAt?: string | null;
}
