// @vitest-environment node
import { createVerify, generateKeyPairSync } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { run, signedAssertion, type Credentials } from '../scripts/web-store.ts';

const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const credentials: Credentials = { clientEmail: 'bot@example.iam.gserviceaccount.com', privateKey, publisherId: 'pub' };
const anyFile = fileURLToPath(import.meta.url);
const ITEM = 'v2/publishers/pub/items/elmgkffgjkeamalglpchfejffhplilnf';

/** Answers the token request, then each given reply in turn; records the calls. */
function stubFetch(...replies: { status?: number; body?: object }[]) {
  const calls: string[] = [];
  vi.stubGlobal('fetch', async (url: string, init: RequestInit = {}) => {
    calls.push(`${init.method ?? 'GET'} ${url.replace('https://chromewebstore.googleapis.com/', '')}`);
    if (url.includes('oauth2')) return new Response(JSON.stringify({ access_token: 't' }));
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer t');
    const { status = 200, body } = replies.shift()!;
    return new Response(body ? JSON.stringify(body) : '', { status });
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe('web store', () => {
  it('signs the token request with the service account key', () => {
    const [header, claims, signature] = signedAssertion(credentials, 1_000_000).split('.');
    expect(createVerify('RSA-SHA256').update(`${header}.${claims}`).verify(publicKey, signature!, 'base64url')).toBe(true);
    expect(JSON.parse(Buffer.from(claims!, 'base64url').toString())).toMatchObject({ iss: credentials.clientEmail, iat: 1000, exp: 1600 });
  });

  it('cancels and submits, and accepts an empty answer', async () => {
    let calls = stubFetch({});
    await run('cancel', credentials, anyFile);
    expect(calls[1]).toBe(`POST ${ITEM}:cancelSubmission`);
    calls = stubFetch({ body: { state: 'PENDING_REVIEW' } });
    expect(await run('submit', credentials, anyFile)).toEqual({ state: 'PENDING_REVIEW' });
    expect(calls[1]).toBe(`POST ${ITEM}:publish`);
  });

  it('uploads and waits until the store has processed the file', async () => {
    const calls = stubFetch({ body: { uploadState: 'IN_PROGRESS' } }, { body: { lastAsyncUploadState: 'SUCCEEDED' } });
    expect(await run('upload', credentials, anyFile, 0)).toEqual({ uploadState: 'SUCCEEDED' });
    expect(calls.slice(1)).toEqual([`POST upload/${ITEM}:upload`, `GET ${ITEM}:fetchStatus`]);
  });

  it('reports a failed upload and a refused request', async () => {
    stubFetch({ body: { uploadState: 'FAILED' } });
    await expect(run('upload', credentials, anyFile)).rejects.toThrow('FAILED');
    stubFetch({ status: 403, body: { error: 'no access' } });
    await expect(run('status', credentials, anyFile)).rejects.toThrow('403');
  });
});
