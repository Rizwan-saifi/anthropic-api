import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  ValidateNested,
  IsIn,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

export class MessageContentDto {
  @IsIn(['user', 'assistant'])
  role: string;

  @IsString()
  content: string;
}

export class SendMessageDto {
  @IsOptional()
  @IsString()
  model?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(128000)
  max_tokens?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MessageContentDto)
  messages: MessageContentDto[];

  @IsOptional()
  @IsString()
  system?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  temperature?: number;
}
