import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { VaultModule } from './vault/vault.module';
import { AnthropicModule } from './anthropic/anthropic.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    VaultModule,
    AnthropicModule,
  ],
})
export class AppModule {}
