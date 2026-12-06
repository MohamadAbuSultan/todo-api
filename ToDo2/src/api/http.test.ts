/**
 * Tests for the API fetch wrapper.
 *
 * These mock the global fetch to cover the three core paths: a successful JSON
 * response, a non-2xx response carrying `{ error }`, and a network failure.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';
import { apiFetch, ApiError } from './http';
import { NETWORK_ERROR_MESSAGE } from '../lib/messages';

function mockFetchResponse(body: unknown, ok: boolean, status: number) {
  return vi.fn().mockResolvedValue({
    ok,
    status,
    json: () => Promise.resolve(body),
  } as Response);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('apiFetch', () => {
  it('returns the parsed JSON body on success', async () => {
    vi.stubGlobal('fetch', mockFetchResponse([{ id: '1', title: 'أ', completed: false }], true, 200));

    const result = await apiFetch<{ id: string }[]>('/todos');

    expect(result).toEqual([{ id: '1', title: 'أ', completed: false }]);
  });

  it('throws ApiError with the translated message on a non-2xx response', async () => {
    vi.stubGlobal('fetch', mockFetchResponse({ error: 'Title cannot be empty' }, false, 400));

    await expect(apiFetch('/todos')).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'لا يمكن أن يكون العنوان فارغًا.',
    });
  });

  it('throws ApiError(0) with the network message when fetch rejects', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('ECONNREFUSED')));

    await expect(apiFetch('/todos')).rejects.toMatchObject({
      name: 'ApiError',
      status: 0,
      message: NETWORK_ERROR_MESSAGE,
    });
  });

  it('falls back to a generic message for an unknown server error', async () => {
    vi.stubGlobal('fetch', mockFetchResponse({ error: 'Something odd' }, false, 500));

    await expect(apiFetch('/todos')).rejects.toMatchObject({
      name: 'ApiError',
      status: 500,
      message: 'حدث خطأ غير متوقع. حاول مرة أخرى.',
    });
  });

  it('throws ApiError with a status-only message when the body is not JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: () => Promise.reject(new Error('invalid json')),
    } as unknown as Response);
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiFetch('/todos')).rejects.toMatchObject({
      name: 'ApiError',
      status: 502,
      message: 'تعذّر تنفيذ الطلب (502)',
    });
  });

  it('is an instance of Error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('x')));
    const error = await apiFetch('/todos').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toBeInstanceOf(Error);
  });
});
