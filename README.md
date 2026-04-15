# Vault Anthropic Server

NestJS server that proxies requests to the Anthropic Claude API, with the API key resolved from a Vault Agent-mounted JSON file or an environment variable.

## Architecture

```
Client  -->  NestJS Server  --reads-->  /vault/secrets/.../anthropic.json  (Vault Agent mounts this)
                            --calls-->  Anthropic API
```

## How the API Key is Resolved

1. **Staging / K8s** — Vault Agent writes the secret as a JSON file to disk at:
   `/vault/secrets/secret/bridge-cp-wtl/anthropic.json`
   (Vault UI breadcrumb: `secrets > secret > bridge-cp-wtl > anthropic`, field `api_key`)
   Override the path with `ANTHROPIC_VAULT_SECRET_PATH`.

2. **Local development** — Set `ANTHROPIC_API_KEY` in your `.env` file.

The service checks the file first; if the file doesn't exist or doesn't contain a key, it falls back to the env var. Supports both flat JSON (`{ "api_key": "..." }`) and KV v2 shape (`{ "data": { "data": { "api_key": "..." } } }`).

## Setup

```bash
npm install
cp .env.example .env   # set ANTHROPIC_API_KEY for local dev
```

### Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `3000` | Server listen port |
| `ANTHROPIC_API_KEY` | Local only | — | API key for local development |
| `ANTHROPIC_VAULT_SECRET_PATH` | No | `/vault/secrets/secret/bridge-cp-wtl/anthropic.json` | Path to Vault Agent-mounted JSON |
| `ANTHROPIC_BASE_URL` | No | `https://api.anthropic.com` | Anthropic API base URL |
| `ANTHROPIC_DEFAULT_MODEL` | No | `claude-sonnet-4-6` | Default model |
| `ANTHROPIC_DEFAULT_MAX_TOKENS` | No | `1024` | Default max tokens |

## Running

```bash
npm run start:dev   # development with hot-reload
npm run build && npm run start:prod   # production
```

## API Usage

### POST /api/messages

Send a message to Claude via this server.

**Minimal request:**

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "content-type: application/json" \
  -d '{"messages": [{"role": "user", "content": "Hello, world"}]}'
```

**Full request with all options:**

```bash
curl -X POST http://localhost:3000/api/messages \
  -H "content-type: application/json" \
  -d '{
    "model": "claude-sonnet-4-6",
    "max_tokens": 1024,
    "system": "You are a helpful assistant.",
    "temperature": 0.7,
    "messages": [
      {"role": "user", "content": "Explain quantum computing in simple terms"}
    ]
  }'
```

**Response** (same as Anthropic API):

```json
{
  "id": "msg_...",
  "type": "message",
  "role": "assistant",
  "content": [{ "type": "text", "text": "..." }],
  "model": "claude-sonnet-4-6",
  "stop_reason": "end_turn",
  "usage": { "input_tokens": 10, "output_tokens": 50 }
}
```

### POST /api/health/vault

Quick health check that verifies the API key resolution and Anthropic connectivity.

```bash
curl -X POST http://localhost:3000/api/health/vault
```
