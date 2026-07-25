import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { CtaType } from '../../../../common/enums';

export class CreateCtaDto {
  @IsString() @MinLength(1) @MaxLength(120)
  title: string;

  @IsEnum(CtaType)
  type: CtaType;

  @IsOptional() @IsString() targetUrl?: string;
  @IsOptional() @IsString() deeplinkPath?: string;
  @IsOptional() @IsObject() formSchema?: Record<string, unknown>;
  @IsOptional() @IsString() style?: string;
  @IsOptional() @IsString() position?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) sortOrder?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) autoShowAfterMinutes?: number;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class UpdateCtaDto extends CreateCtaDto {
  @IsOptional() @IsString() declare title: string;
  @IsOptional() @IsEnum(CtaType) declare type: CtaType;
}

export class ToggleCtaDto {
  @IsBoolean()
  isActive: boolean;
}

export class ClickCtaDto {
  @IsOptional() @IsObject()
  formData?: Record<string, unknown>;
}
