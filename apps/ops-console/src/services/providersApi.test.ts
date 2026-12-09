import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { api } from './api';
import {
  createProviderKey,
  getProviderPreference,
  listProviderKeys,
  revokeProviderKey,
  setProviderPreference,
  testProviderKey,
} from './providersApi';

type CapturedConfig = {
  method?: string;
  url?: string;
  data?: unknown;
};

let captured: CapturedConfig = {};

const noopStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
  clear: () => undefined,
};

function stubAdapter(payload: unknown) {
  api.defaults.adapter = async (config) => {
    captured = config as unknown as CapturedConfig;
    return { data: payload, status: 200, statusText: 'OK', headers: {}, config };
  };
}

function sentBody(): Record<string, unknown> {
  if (typeof captured.data === 'string') {
    return JSON.parse(captured.data) as Record<string, unknown>;
  }
  return (captured.data ?? {}) as Record<string, unknown>;
}

beforeEach(() => {
  vi.stubGlobal('sessionStorage', noopStorage);
  vi.stubGlobal('localStorage', noopStorage);
  captured = {};
  stubAdapter([]);
});

afterEach(() => {
  vi.unstubAllGlobals();
  delete api.defaults.adapter;
});

describe('providers API client', () => {
  it('lists provider keys', async () => {
    await listProviderKeys();
    expect(captured.method).toBe('get');
    expect(captured.url).toBe('/providers/keys');
  });

  it('creates a provider key without changing the payload', async () => {
    const payload = { provider_name: 'openai', key_name: 'primary', api_key: 'secret' };
    await createProviderKey(payload);
    expect(captured.method).toBe('post');
    expect(captured.url).toBe('/providers/keys');
    expect(sentBody()).toEqual(payload);
  });

  it('tests and revokes a provider key by id', async () => {
    await testProviderKey('key-1');
    expect(captured.url).toBe('/providers/keys/key-1/test');

    await revokeProviderKey('key-1');
    expect(captured.url).toBe('/providers/keys/key-1/revoke');
  });

  it('reads and updates the preferred provider key', async () => {
    await getProviderPreference();
    expect(captured.method).toBe('get');
    expect(captured.url).toBe('/providers/preference');

    await setProviderPreference('key-1');
    expect(captured.method).toBe('post');
    expect(captured.url).toBe('/providers/preference');
    expect(sentBody()).toEqual({ key_id: 'key-1' });
  });
});
