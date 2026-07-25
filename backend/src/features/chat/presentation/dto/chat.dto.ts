import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { ChatMode } from '../../../../common/enums';
import { MAX_MESSAGE_LENGTH } from '../../application/text-sanitizer';

export class HistoryQueryDto {
  @IsOptional() @IsUUID() beforeId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number;
}

export class ModeratorMessageDto {
  @IsString() @MinLength(1) @MaxLength(MAX_MESSAGE_LENGTH)
  text: string;

  @IsOptional() @IsUUID()
  replyToMessageId?: string;
}

export class AnnouncementDto {
  @IsString() @MinLength(1) @MaxLength(MAX_MESSAGE_LENGTH)
  text: string;
}

export class ChatModeDto {
  @IsEnum(ChatMode)
  mode: ChatMode;

  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  slowSeconds?: number;
}

export class BlockUserDto {
  @IsUUID()
  userId: string;

  @IsOptional() @IsString() @MaxLength(300)
  reason?: string;
}

export class BannedWordDto {
  @IsString() @MinLength(1) @MaxLength(100)
  word: string;
}
