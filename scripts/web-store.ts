/**
 * Talks to the Chrome Web Store API: `npm run store -- <status|cancel|upload|submit>`.
 * Setup is in docs/maintenance-runbook.md. The key and publisher ID live outside the
 * repository, in ~/.config/calmuse/ (or the folder in CALMUSE_STORE_DIR).
 */
import { createSign } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import pkg from '../package.json' with { type: 'json' };

const EXTENSION_ID = 'elmgkffgjkeamalglpchfejffhplilnf';
const API = 'https://chromewebstore.googleapis.com';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SCOPE = 'https://www.googleapis.com/auth/chromewebstore';

export const COMMANDS = ['status', 'cancel', 'upload', 'submit'] as const;
export type Command = (typeof COMMANDS)[number];

export interface Credentials {
  clientEmail: string;
  privateKey: string;
  publisherId: string;
}

interface UploadResult {
  crxVersion?: string;
  uploadState?: string;
}
interface Status {
  publishedItemRevisionStatus?: unknown;
  submittedItemRevisionStatus?: unknown;
  lastAsyncUploadState?: string;
  takenDown?: boolean;
  warned?: boolean;
}

/** A signed request for an access token, as Google's service accounts require. */
export function signedAssertion({ clientEmail, privateKey }: Credentials, now = Date.now()): string {
  const part = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const iat = Math.floor(now / 1000);
  const body = `${part({ alg: 'RS256', typ: 'JWT' })}.${part({ iss: clientEmail, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 600 })}`;
  return `${body}.${createSign('RSA-SHA256').update(body).sign(privateKey, 'base64url')}`;
}

async function request<T>(url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${text}`);
  return (text ? JSON.parse(text) : {}) as T;
}

export async function run(command: Command, credentials: Credentials, zipPath: string, pollMs = 3000): Promise<unknown> {
  const { access_token: token } = await request<{ access_token: string }>(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: signedAssertion(credentials) }),
  });
  const headers = { Authorization: `Bearer ${token}` };
  const item = `v2/publishers/${credentials.publisherId}/items/${EXTENSION_ID}`;
  const status = () => request<Status>(`${API}/${item}:fetchStatus`, { headers });

  if (command === 'status') {
    const { publishedItemRevisionStatus: published, submittedItemRevisionStatus: submitted, lastAsyncUploadState, takenDown, warned } = await status();
    return { published, submitted, lastAsyncUploadState, takenDown, warned };
  }
  if (command === 'cancel') return request(`${API}/${item}:cancelSubmission`, { method: 'POST', headers });
  if (command === 'submit') return request(`${API}/${item}:publish`, { method: 'POST', headers });

  const result = await request<UploadResult>(`${API}/upload/${item}:upload`, { method: 'POST', headers, body: readFileSync(zipPath) });
  let state = result.uploadState;
  for (let i = 0; state?.endsWith('IN_PROGRESS') && i < 40; i++) {
    await new Promise((resolve) => setTimeout(resolve, pollMs));
    state = (await status()).lastAsyncUploadState;
  }
  if (state !== 'SUCCEEDED') throw new Error(`The upload did not succeed: ${state ?? 'no state returned'}`);
  return { ...result, uploadState: state };
}

function loadCredentials(): Credentials {
  const dir = process.env.CALMUSE_STORE_DIR ?? join(homedir(), '.config/calmuse');
  const keyFile = join(dir, 'store-key.json');
  const idFile = join(dir, 'publisher-id');
  for (const file of [keyFile, idFile]) if (!existsSync(file)) throw new Error(`${file} is missing. See "Store access" in docs/maintenance-runbook.md.`);
  const key = JSON.parse(readFileSync(keyFile, 'utf8')) as { client_email: string; private_key: string };
  return { clientEmail: key.client_email, privateKey: key.private_key, publisherId: readFileSync(idFile, 'utf8').trim() };
}

async function main(): Promise<void> {
  const command = process.argv[2] as Command;
  if (!COMMANDS.includes(command)) throw new Error(`Usage: npm run store -- <${COMMANDS.join('|')}>`);
  const zip = `calmuse-${pkg.version}.zip`;
  const zipPath = fileURLToPath(new URL(`../${zip}`, import.meta.url));
  if (command === 'upload' && !existsSync(zipPath)) throw new Error(`${zip} is missing: run \`npm run build && npm run zip\` first.`);
  console.log(JSON.stringify(await run(command, loadCredentials(), zipPath), null, 2));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
