import { NextRequest, NextResponse } from 'next/server';
import * as Lark from '@larksuiteoapi/node-sdk';

export const runtime = 'nodejs';

const verificationToken = process.env.FEISHU_VERIFICATION_TOKEN ?? '';
const encryptKey = process.env.FEISHU_ENCRYPT_KEY ?? '';

// Register handlers for the events you subscribed in Feishu Console.
const eventDispatcher = new Lark.EventDispatcher({
  verificationToken,
  encryptKey,
}).register({
  'im.message.receive_v1': async (data: any) => {
    console.log('[feishu] im.message.receive_v1', data?.event_id ?? '');
  },
});

export async function POST(request: NextRequest) {
  let payload: Record<string, any>;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  // Handle URL verification challenge during callback URL setup.
  if (payload?.type === 'url_verification' || payload?.encrypt) {
    if (payload?.encrypt && !encryptKey) {
      return NextResponse.json(
        { error: 'Missing FEISHU_ENCRYPT_KEY for encrypted challenge' },
        { status: 500 }
      );
    }

    try {
      const { isChallenge, challenge } = Lark.generateChallenge(payload, {
        encryptKey,
      });

      if (isChallenge) {
        return NextResponse.json(challenge);
      }
    } catch {
      // Fallback for plain, non-encrypted challenge payload.
      if (payload?.type === 'url_verification' && payload?.challenge) {
        return NextResponse.json({ challenge: payload.challenge });
      }

      return NextResponse.json(
        { error: 'Failed to parse challenge request' },
        { status: 400 }
      );
    }
  }

  try {
    const headers = Object.fromEntries(request.headers.entries());
    const assignedPayload = Object.assign(Object.create({ headers }), payload);

    await eventDispatcher.invoke(assignedPayload, {
      needCheck: Boolean(verificationToken || encryptKey),
    });

    return NextResponse.json({ code: 0, msg: 'ok' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    console.error('[feishu] event dispatch error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
