import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosError } from 'axios';
import { VaultService } from '../vault/vault.service';
import { SendMessageDto } from './dto/send-message.dto';

export interface AnthropicResponse {
  id: string;
  type: string;
  role: string;
  content: Array<{ type: string; text: string }>;
  model: string;
  stop_reason: string;
  stop_sequence: string | null;
  usage: { input_tokens: number; output_tokens: number };
}

@Injectable()
export class AnthropicService {
  private readonly logger = new Logger(AnthropicService.name);

  constructor(
    private readonly vaultService: VaultService,
    private readonly configService: ConfigService,
  ) {}

  async sendMessage(dto: SendMessageDto): Promise<AnthropicResponse> {
    const apiKey = this.vaultService.getAnthropicApiKey();
    if (!apiKey) {
      throw {
        statusCode: 500,
        message:
          'Anthropic API key not available. Set ANTHROPIC_API_KEY or mount the Vault secret.',
        type: 'configuration_error',
      };
    }

    const baseUrl = this.configService.get<string>('anthropic.baseUrl');
    const defaultModel = this.configService.get<string>(
      'anthropic.defaultModel',
    );
    const defaultMaxTokens = this.configService.get<number>(
      'anthropic.defaultMaxTokens',
    );

    const payload: Record<string, unknown> = {
      model: dto.model || defaultModel,
      max_tokens: dto.max_tokens || defaultMaxTokens,
      messages: dto.messages,
    };

    if (dto.system) {
      payload.system = dto.system;
    }
    if (dto.temperature !== undefined) {
      payload.temperature = dto.temperature;
    }

    try {
      this.logger.debug(
        `Sending request to Anthropic API (model: ${payload.model})`,
      );

      const response = await axios.post<AnthropicResponse>(
        `${baseUrl}/v1/messages`,
        payload,
        {
          headers: {
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
            'content-type': 'application/json',
          },
          timeout: 120_000,
        },
      );

      return response.data;
    } catch (error) {
      if (error instanceof AxiosError && error.response) {
        this.logger.error(
          `Anthropic API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`,
        );

        throw {
          statusCode: error.response.status,
          message:
            error.response.data?.error?.message || 'Anthropic API error',
          type: error.response.data?.error?.type || 'api_error',
        };
      }
      throw error;
    }
  }
}
