const endpoint = 'https://cdnsun.com/api/';

type Scalar = string | number | boolean;
export type Query = Record<string, Scalar | readonly Scalar[]>;
export type JsonValue = Scalar | null | JsonValue[] | { [key: string]: JsonValue };

function isObject(value: JsonValue | undefined): value is { [key: string]: JsonValue } {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export class ApiError extends Error {
  readonly status: number;
  declare readonly body: JsonValue | undefined;

  constructor(status: number, body?: JsonValue) {
    super(isObject(body) && typeof body.message === 'string' ? body.message : 'CDNsun API error');
    this.name = 'ApiError';
    this.status = status;
    Object.defineProperty(this, 'body', { value: body });
  }
}

function appendQuery(params: URLSearchParams, data: Query | JsonValue) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new TypeError('invalid CDNsun query parameters');
  }

  for (const [key, value] of Object.entries(data)) {
    const list = Array.isArray(value);
    for (const item of list ? value : [value]) {
      if (typeof item !== 'string' && typeof item !== 'boolean' && !Number.isFinite(item)) {
        throw new TypeError('invalid CDNsun query parameters');
      }
      params.append(list ? `${key}[]` : key, String(item));
    }
  }
}

export class CdnApiClient {
  readonly #authorization: string;

  constructor(username: string, password: string) {
    if (typeof username !== 'string' || !username || username.includes(':') ||
        typeof password !== 'string' || !password) {
      throw new TypeError('invalid CDNsun API credentials');
    }
    this.#authorization = 'Basic ' + Buffer.from(`${username}:${password}`).toString('base64');
  }

  get(path: string, data?: Query): Promise<JsonValue> {
    return this.#request('GET', path, data);
  }

  post(path: string, data?: JsonValue): Promise<JsonValue> {
    return this.#request('POST', path, data);
  }

  put(path: string, data?: JsonValue): Promise<JsonValue> {
    return this.#request('PUT', path, data);
  }

  delete(path: string, data?: JsonValue): Promise<JsonValue> {
    return this.#request('DELETE', path, data);
  }

  async #request(method: string, path: string, data?: Query | JsonValue): Promise<JsonValue> {
    if (typeof path !== 'string' || /[:\\#?%\s\p{Cc}]/u.test(path) ||
        path.split('/').some(part => !part || part === '.' || part === '..')) {
      throw new TypeError('invalid CDNsun API resource');
    }

    const url = new URL(endpoint + path);
    let body: string | undefined;
    if (data !== undefined) {
      if (method === 'GET') {
        appendQuery(url.searchParams, data);
      } else {
        body = JSON.stringify(data);
      }
    }

    const response = await fetch(url, {
      method,
      headers: {
        Authorization: this.#authorization,
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body,
      redirect: 'manual',
      signal: AbortSignal.timeout(30_000)
    });

    if (response.status === 204) return null;

    let result: JsonValue;
    try {
      const bytes = await response.arrayBuffer();
      result = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    } catch (error) {
      if (!response.ok) throw new ApiError(response.status);
      throw error;
    }

    if (!response.ok || (isObject(result) && (result.status === 'error' ||
        (typeof result.response_code === 'number' && result.response_code >= 400)))) {
      throw new ApiError(response.status, result);
    }
    return result;
  }
}
