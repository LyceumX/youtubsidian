# Ian's Blog

Personal blog of Ian Xie.

## Getting Started

First, install dependencies:

```bash
npm install
```

Then, run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Build for Production

```bash
npm run build
```

## Feishu Event Callback Setup

This project now includes `@larksuiteoapi/node-sdk` and a callback endpoint for Feishu event subscriptions:

- Callback URL: `http://<your-domain>/api/feishu/event`
- Route file: `src/app/api/feishu/event/route.ts`

### 1. Configure env

Create `.env.local` from `.env.example` and fill values from Feishu developer console:

```bash
cp .env.example .env.local
```

Required for request URL verification and secure callback:

- `FEISHU_VERIFICATION_TOKEN`
- `FEISHU_ENCRYPT_KEY` (required if encryption is enabled)

### 2. Configure Feishu console

In Feishu Open Platform:

1. Go to your app -> Events & Callbacks -> Event Subscriptions.
2. Set Request URL to `/api/feishu/event` on your public domain.
3. Keep token/encryption settings consistent with your `.env.local` values.
4. Save and verify. The route responds to `url_verification` challenge automatically.

### If You See "\u672a\u68c0\u6d4b\u5230\u5e94\u7528\u8fde\u63a5\u4fe1\u606f"

That message is for **long connection mode** (persistent connection), not webhook URL mode.

You have two options:

1. Use webhook mode: select "\u53d1\u9001\u4e8b\u4ef6\u5230\u5f00\u53d1\u8005\u670d\u52a1\u5668" and keep using `/api/feishu/event`.
2. Use long connection mode: keep a local WS client online first, then click save in Feishu console.

Start long connection client:

```bash
FEISHU_APP_ID=cli_xxx FEISHU_APP_SECRET=xxx npm run feishu:ws
```

Optional when encrypted push is enabled:

```bash
FEISHU_ENCRYPT_KEY=xxx FEISHU_APP_ID=cli_xxx FEISHU_APP_SECRET=xxx npm run feishu:ws
```

Long connection client script:

- `scripts/feishu-ws.mjs`

If still not detected, check all four items:

1. The app type is enterprise self-built (not marketplace app).
2. `FEISHU_APP_ID` and `FEISHU_APP_SECRET` belong to the exact app page you are configuring.
3. `npm run feishu:ws` is still running when you click Save.
4. Your machine can access Feishu network (no proxy/firewall blocking WebSocket).

### 3. Add business handlers

Event handling is registered through `EventDispatcher` in:

- `src/app/api/feishu/event/route.ts`

Replace/add `.register({ ... })` handlers for the specific event types you subscribe to.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme).

Check out our [Next.js deployment documentation](https://nextjs.org/docs/deployment) for more details.
