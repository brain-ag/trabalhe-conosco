import { TextDecoder, TextEncoder } from 'node:util';
import '@testing-library/jest-dom';

Object.assign(globalThis, {
  TextDecoder,
  TextEncoder
});

type HeaderTuples = [string, string][];

function toHeaderTuples(init?: HeadersInit): HeaderTuples {
  if (init === undefined) {
    return [];
  }

  if (Array.isArray(init)) {
    return init.map(([key, value]) => [key, value]);
  }

  if (typeof Headers !== 'undefined' && init instanceof Headers) {
    const tuples: HeaderTuples = [];
    init.forEach((value, key) => {
      tuples.push([key, value]);
    });
    return tuples;
  }

  return Object.entries(init as Record<string, string>);
}

class TestHeaders {
  private readonly map = new Map<string, string>();

  constructor(init?: HeadersInit) {
    for (const [key, value] of toHeaderTuples(init)) {
      this.set(key, value);
    }
  }

  set(name: string, value: string): void {
    this.map.set(name.toLowerCase(), value);
  }

  get(name: string): string | null {
    return this.map.get(name.toLowerCase()) ?? null;
  }

  has(name: string): boolean {
    return this.map.has(name.toLowerCase());
  }

  entries(): IterableIterator<[string, string]> {
    return this.map.entries();
  }

  forEach(callback: (value: string, key: string) => void): void {
    for (const [key, value] of this.map.entries()) {
      callback(value, key);
    }
  }
}

class TestRequest {
  readonly url: string;
  readonly method: string;
  readonly headers: TestHeaders;
  readonly body: BodyInit | null;

  constructor(input: string | TestRequest, init: RequestInit = {}) {
    this.url = typeof input === 'string' ? input : input.url;
    this.method = (init.method ?? 'GET').toUpperCase();
    this.headers = new TestHeaders(init.headers);
    this.body = init.body ?? null;
  }
}

class TestResponse {
  readonly status: number;
  readonly ok: boolean;
  readonly headers: TestHeaders;
  private readonly bodyText: string;

  constructor(body?: BodyInit | null, init: ResponseInit = {}) {
    this.status = init.status ?? 200;
    this.ok = this.status >= 200 && this.status < 300;
    this.headers = new TestHeaders(init.headers);
    this.bodyText = typeof body === 'string' ? body : '';
  }

  clone(): TestResponse {
    return new TestResponse(this.bodyText, {
      status: this.status,
      headers: Object.fromEntries(this.headers.entries())
    });
  }

  json(): Promise<unknown> {
    return Promise.resolve(JSON.parse(this.bodyText) as unknown);
  }

  text(): Promise<string> {
    return Promise.resolve(this.bodyText);
  }
}

Object.assign(globalThis, {
  Headers: TestHeaders,
  Request: TestRequest,
  Response: TestResponse
});

if (typeof globalThis.fetch !== 'function') {
  globalThis.fetch = () =>
    Promise.reject(new Error('fetch is not available in this test'));
}
