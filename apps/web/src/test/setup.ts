import { TextDecoder, TextEncoder } from 'node:util';
import '@testing-library/jest-dom';

Object.assign(globalThis, {
  TextDecoder,
  TextEncoder
});

if (typeof globalThis.fetch !== 'function') {
  globalThis.fetch = () =>
    Promise.reject(new Error('fetch is not available in this test'));
}
