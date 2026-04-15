export default () => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  anthropic: {
    baseUrl: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',
    defaultModel: process.env.ANTHROPIC_DEFAULT_MODEL || 'claude-sonnet-4-6',
    defaultMaxTokens:
      parseInt(process.env.ANTHROPIC_DEFAULT_MAX_TOKENS, 10) || 1024,
  },
});
