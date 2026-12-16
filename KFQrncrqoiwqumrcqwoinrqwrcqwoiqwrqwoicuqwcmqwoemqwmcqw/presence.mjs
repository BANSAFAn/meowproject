const TOKEN = (process.env.DISCORD_BOT_TOKEN || '').trim();
if (!TOKEN) {
  console.error('Missing DISCORD_BOT_TOKEN environment variable.');
  process.exit(1);
}

const GATEWAY_URL = 'wss://gateway.discord.gg/?v=10&encoding=json';
const FRAME_INTERVAL_MS = 15000;

const FRAMES = [
  { status: 'idle', state: '(=^･ω･^=) zZz... спить на meowlab.fun' },
  { status: 'idle', state: '(=^･ω･^=) Zzz... сниться Minecraft' },
  { status: 'online', state: '(=^･o･^=) прокидається та потягується~' },
  { status: 'online', state: '(=^･ω･^=)ﾉ мур! перевіряє /safe та /server' },
  { status: 'online', state: 'ε=ε=(ﾉ^･ω･)ﾉ бігає по 128+ серверах!' },
  { status: 'online', state: '~( =^･ω･^)= рахує онлайн · /top-servers' },
  { status: 'online', state: '(=^･ᴥ･^=) відпочиває на meowlab.fun' },
  { status: 'idle', state: '(=^-ω-^=) згортається клубочком...' },
];

let ws = null;
let seq = null;
let heartbeatTimer = null;
let frameTimer = null;
let frameIndex = 0;

function sendPayload(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function pushPresence() {
  const frame = FRAMES[frameIndex % FRAMES.length];
  frameIndex = (frameIndex + 1) % FRAMES.length;
  sendPayload({
    op: 3,
    d: {
      since: frame.status === 'idle' ? Date.now() : null,
      activities: [
        {
          name: 'Custom Status',
          type: 4,
          state: frame.state,
        },
      ],
      status: frame.status,
      afk: frame.status === 'idle',
    },
  });
}

function stopTimers() {
  if (heartbeatTimer) {
    clearInterval(heartbeatTimer);
    heartbeatTimer = null;
  }
  if (frameTimer) {
    clearInterval(frameTimer);
    frameTimer = null;
  }
}

function connect() {
  stopTimers();
  ws = new WebSocket(GATEWAY_URL);

  ws.addEventListener('open', () => {
    console.log('[MeowLab Presence] Connected to Discord Gateway.');
  });

  ws.addEventListener('message', (event) => {
    let msg;
    try {
      msg = JSON.parse(String(event.data));
    } catch {
      return;
    }

    if (msg.s !== null && msg.s !== undefined) {
      seq = msg.s;
    }

    if (msg.op === 10) {
      const interval = Number(msg.d?.heartbeat_interval || 41250);
      heartbeatTimer = setInterval(() => {
        sendPayload({ op: 1, d: seq });
      }, interval);

      sendPayload({
        op: 2,
        d: {
          token: TOKEN,
          intents: 0,
          properties: {
            os: 'linux',
            browser: 'meowlab',
            device: 'meowlab',
          },
          presence: {
            since: Date.now(),
            activities: [
              {
                name: 'Custom Status',
                type: 4,
                state: FRAMES[0].state,
              },
            ],
            status: FRAMES[0].status,
            afk: true,
          },
        },
      });
    } else if (msg.op === 1) {
      sendPayload({ op: 1, d: seq });
    } else if (msg.op === 7 || msg.op === 9) {
      ws.close();
    } else if (msg.t === 'READY') {
      console.log(`[MeowLab Presence] Online as ${msg.d?.user?.username || 'MeowLab Bot'} — animating cat status!`);
      frameIndex = 1;
      if (frameTimer) clearInterval(frameTimer);
      frameTimer = setInterval(pushPresence, FRAME_INTERVAL_MS);
    }
  });

  ws.addEventListener('close', (ev) => {
    stopTimers();
    console.log(`[MeowLab Presence] Disconnected (${ev.code}). Reconnecting in 5s...`);
    setTimeout(connect, 5000);
  });

  ws.addEventListener('error', () => {
    try {
      ws.close();
    } catch {}
  });
}

connect();
