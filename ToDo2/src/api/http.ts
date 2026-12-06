/**
 * Minimal, typed fetch wrapper.
 *
 * Responsibilities:
 * - Build the request URL from the optional base URL (`VITE_API_BASE_URL`) plus
 *   a relative path (in development the path hits the Vite proxy).
 * - Send and receive JSON.
 * - Translate transport and server failures into a typed `ApiError` whose
 *   message is always Arabic.
 */

import { NETWORK_ERROR_MESSAGE, translateError } from '../lib/messages';

/** A normalized error for any failed API interaction. */
export class ApiError extends Error {
  /** HTTP status; 0 means the request never reached the server. */
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Perform a JSON request and return the parsed body.
 * @param path relative path, e.g. `/todos`
 * @param init optional fetch options; headers are merged with JSON defaults
 * @returns the parsed JSON body (typed by the caller)
 * @throws {ApiError} on network failure or a non-2xx response
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const base = import.meta.env.VITE_API_BASE_URL ?? '';
  const url = `${base}${path}`;

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(0, NETWORK_ERROR_MESSAGE);
  }

  if (!response.ok) {
    let serverMessage = '';
    try {
      const body = (await response.json()) as { error?: unknown };
      if (body && typeof body.error === 'string') {
        serverMessage = body.error;
      }
    } catch {
      // A non-JSON error body is fine; fall back to a generic message.
    }
    const message = serverMessage
      ? translateError(serverMessage)
      : `تعذّر تنفيذ الطلب (${response.status})`;
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
