# CDNsun CDN API client for TypeScript

A TypeScript client for the CDNsun CDN API.

## Requirements

TypeScript 6.0 or later and Node.js 22 or later with npm. The examples use `@types/node`.

## Installation

Clone this repository next to your application and run these commands from your application's directory:

```bash
npm --prefix ../cdn-api-client-typescript install
npm --prefix ../cdn-api-client-typescript run build
npm install ../cdn-api-client-typescript
```

## Authentication

Set `CDNSUN_USERNAME` and `CDNSUN_PASSWORD` to your [CDN API credentials](https://cdnsun.com/knowledgebase/api/creating-and-accessing-a-cdn-api), not your dashboard login.

## Usage

Call `get`, `post`, `put` or `delete` with a relative path and optional data. Pass an object for GET query parameters and a JSON value for other methods. Each call returns a `Promise<cdnsun.JsonValue>` that resolves to the complete decoded JSON response.

### Get CDN service reports

Save this example as `reports.mts`:

```typescript
import * as cdnsun from 'cdnsun';

const { CDNSUN_USERNAME, CDNSUN_PASSWORD } = process.env;
if (!CDNSUN_USERNAME || !CDNSUN_PASSWORD) throw new Error('Missing CDN API credentials');

const client = new cdnsun.CdnApiClient(CDNSUN_USERNAME, CDNSUN_PASSWORD);
const report = await client.get('cdns/123/reports', { type: 'GB', period: '24h' });
console.log(report);
```

Replace `123` with your CDN service ID. Compile and run the example:

```bash
npx tsc --ignoreConfig --strict --module nodenext --types node reports.mts
node reports.mjs
```

### Purge CDN service content

Use the same client to remove files from the CDN cache:

```typescript
const response = await client.post('cdns/123/purge', {
  purge_paths: ['/images/image1.jpg', '/images/image2.jpg']
});
```

## Error handling

If the request fails, the Promise rejects. API errors include the error message, HTTP status code and JSON response body, if available.

```typescript
try {
  const service = await client.get('cdns/123');
  console.log(service);
} catch (error) {
  if (error instanceof cdnsun.ApiError) {
    console.error(`HTTP ${error.status}: ${error.message}`);
  } else {
    console.error(error instanceof Error ? error.message : error);
  }
}
```

## API documentation

[CDNsun CDN API documentation](https://cdnsun.com/knowledgebase/api/documentation)
