const SENSITIVE_KEY_PATTERN =
  /(document|cpf|cnpj|password|secret|authorization|cookie|database_url|connectionstring)/i;

export function redactSensitive(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitive(item));
  }

  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        result[key] = '[REDACTED]';
      } else {
        result[key] = redactSensitive(nested);
      }
    }
    return result;
  }

  return value;
}

export function redactDocument(document: string): string {
  if (document.length <= 4) {
    return '[REDACTED]';
  }

  return `${'*'.repeat(Math.max(document.length - 4, 0))}${document.slice(-4)}`;
}
