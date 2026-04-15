import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { existsSync, readFileSync } from 'node:fs';

/**
 * Resolve Anthropic API key for direct Claude calls.
 *
 * Vault UI (breadcrumb): secrets > secret > bridge-cp-wtl > anthropic
 *   i.e. KV mount `secret`, path `bridge-cp-wtl/anthropic`, field `api_key`.
 * KV v2 HTTP API: secret/data/bridge-cp-wtl/anthropic
 *
 * Staging/K8s: Vault Agent writes that secret as JSON to the default path below
 * (mirrors mount + folder + secret name). Override with ANTHROPIC_VAULT_SECRET_PATH.
 *
 * Local: use ANTHROPIC_API_KEY in .env
 */
const VAULT_ANTHROPIC_SECRET_PATH =
  process.env.ANTHROPIC_VAULT_SECRET_PATH ||
  '/vault/secrets/secret/bridge-cp-wtl/anthropic.json';

function extractApiKey(parsed: unknown): string | undefined {
  if (!parsed || typeof parsed !== 'object') return undefined;

  const root = parsed as Record<string, unknown>;

  // Flat JSON: { "api_key": "..." } (Vault Agent template or manual file)
  const flat = root.api_key ?? root.ANTHROPIC_API_KEY;
  if (typeof flat === 'string' && flat.trim()) return flat.trim();

  // KV v2 read/export shape: { "data": { "data": { "api_key": "..." } } }
  const data = root.data;
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const inner = (data as Record<string, unknown>).data;
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) {
      const k =
        (inner as Record<string, unknown>).api_key ??
        (inner as Record<string, unknown>).ANTHROPIC_API_KEY;
      if (typeof k === 'string' && k.trim()) return k.trim();
    }
  }

  return undefined;
}

@Injectable()
export class VaultService implements OnModuleInit {
  private readonly logger = new Logger(VaultService.name);

  onModuleInit() {
    const key = this.getAnthropicApiKey();
    if (key) {
      this.logger.log(
        `Anthropic API key resolved (source: ${existsSync(VAULT_ANTHROPIC_SECRET_PATH) ? 'vault file' : 'env'})`,
      );
    } else {
      this.logger.warn(
        'No Anthropic API key found — set ANTHROPIC_API_KEY or mount the Vault secret file',
      );
    }
  }

  getAnthropicApiKey(): string | undefined {
    try {
      if (existsSync(VAULT_ANTHROPIC_SECRET_PATH)) {
        const raw = readFileSync(VAULT_ANTHROPIC_SECRET_PATH, 'utf8');
        const key = extractApiKey(JSON.parse(raw));
        if (key) return key;
      }
    } catch (e) {
      this.logger.warn(
        `Could not read vault secret: ${(e as Error).message}`,
      );
    }

    return process.env.ANTHROPIC_API_KEY?.trim() || undefined;
  }
}
