import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import {
  ChatMode,
  VideoControlMode,
  ViewMode,
  WebinarStatus,
} from '../../../../common/enums';

export class CreateWebinarDto {
  @IsString()
  @MinLength(2)
  @MaxLength(200)
  title: string;

  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() speakerName?: string;
  @IsOptional() @IsString() speakerTitle?: string;
  @IsOptional() @IsString() speakerPhotoUrl?: string;

  // Xom havola yoki videoId — server videoId'ni ajratib oladi
  @IsOptional() @IsString() youtubeUrl?: string;

  @IsOptional() @IsISO8601() scheduledAt?: string;

  @IsOptional() @IsEnum(VideoControlMode) videoControlMode?: VideoControlMode;
  @IsOptional() @IsEnum(ChatMode) chatMode?: ChatMode;

  @IsOptional() @Type(() => Number) @IsInt() @Min(0) viewersExtra?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) chatSlowSeconds?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) viewersNamesCount?: number;
  @IsOptional() @IsBoolean() accessOpen?: boolean;
  @IsOptional() @IsBoolean() joinAnnounce?: boolean;
  @IsOptional() @IsBoolean() recordedSync?: boolean;
  @IsOptional() @IsString() @MaxLength(2000) slideUrl?: string;
}

export class UpdateWebinarDto extends CreateWebinarDto {
  @IsOptional() @IsString() declare title: string;
  @IsOptional() @IsEnum(ViewMode) viewMode?: ViewMode;
}

export class ListWebinarsQueryDto {
  @IsOptional() @IsEnum(WebinarStatus) status?: WebinarStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number;
}
