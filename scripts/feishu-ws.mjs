import * as Lark from '@larksuiteoapi/node-sdk';
import fs from 'node:fs';
import path from 'node:path';

function loadEnvFile(fileName) {
  const filePath = path.resolve(process.cwd(), fileName);
  if (!fs.existsSync(filePath)) {
    return false;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!process.env[key]) {
      process.env[key] = value;
    }
  }

  return true;
}

const hasEnvLocal = loadEnvFile('.env.local');
const hasEnv = loadEnvFile('.env');

const appId = process.env.FEISHU_APP_ID;
const appSecret = process.env.FEISHU_APP_SECRET;
const encryptKey = process.env.FEISHU_ENCRYPT_KEY;

if (!appId || !appSecret) {
  console.error('Missing FEISHU_APP_ID or FEISHU_APP_SECRET');
  if (!hasEnvLocal && !hasEnv) {
    console.error('No .env.local or .env found in project root.');
  }
  console.error('Example 1: FEISHU_APP_ID=cli_xxx FEISHU_APP_SECRET=xxx npm run feishu:ws');
  console.error('Example 2: put FEISHU_APP_ID/FEISHU_APP_SECRET in .env.local then run npm run feishu:ws');
  process.exit(1);
}

const wsClient = new Lark.WSClient({
  appId,
  appSecret,
  loggerLevel: Lark.LoggerLevel.debug,
});

const eventDispatcher = new Lark.EventDispatcher({
  encryptKey,
}).register({
  'im.message.receive_v1': async (data) => {
    console.log('[feishu-ws] im.message.receive_v1:', data?.event_id ?? '');
  },
});

console.log('[feishu-ws] starting long connection...');
console.log('[feishu-ws] appId:', `${appId.slice(0, 6)}...${appId.slice(-4)}`);
console.log('[feishu-ws] checks: app must be enterprise self-built, and appId must match the app page in Feishu console.');

Promise.resolve(wsClient.start({ eventDispatcher })).catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[feishu-ws] start failed:', message);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  console.error('[feishu-ws] unhandled rejection:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('[feishu-ws] uncaught exception:', error.message);
});
