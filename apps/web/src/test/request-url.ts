export function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') {
    return input;
  }

  if (input instanceof URL) {
    return input.toString();
  }

  return input.url;
}

export function requestMethod(
  input: RequestInfo | URL,
  init?: RequestInit
): string {
  if (typeof init?.method === 'string' && init.method.length > 0) {
    return init.method.toUpperCase();
  }

  if (
    typeof input !== 'string' &&
    !(input instanceof URL) &&
    typeof input.method === 'string'
  ) {
    return input.method.toUpperCase();
  }

  return 'GET';
}
