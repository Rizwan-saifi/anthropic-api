import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpException,
  Logger,
} from '@nestjs/common';
import { AnthropicService } from './anthropic.service';
import { SendMessageDto } from './dto/send-message.dto';

@Controller('api')
export class AnthropicController {
  private readonly logger = new Logger(AnthropicController.name);

  constructor(private readonly anthropicService: AnthropicService) {}

  @Post('messages')
  @HttpCode(200)
  async sendMessage(@Body() dto: SendMessageDto) {
    try {
      return await this.anthropicService.sendMessage(dto);
    } catch (error) {
      if (error?.statusCode) {
        throw new HttpException(
          { message: error.message, type: error.type },
          error.statusCode,
        );
      }
      this.logger.error(`Unexpected error: ${error.message}`, error.stack);
      throw new HttpException('Internal server error', 500);
    }
  }

  @Post('health/vault')
  @HttpCode(200)
  async checkVault() {
    try {
      await this.anthropicService.sendMessage({
        messages: [{ role: 'user', content: 'ping' }],
        max_tokens: 1,
      });
      return { status: 'ok', message: 'Vault secret retrieved and Anthropic API reachable' };
    } catch {
      return { status: 'error', message: 'Failed to reach Anthropic via Vault-stored key' };
    }
  }
}
