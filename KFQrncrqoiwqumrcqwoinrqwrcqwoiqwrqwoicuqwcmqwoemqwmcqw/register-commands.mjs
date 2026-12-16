/**
 * One-time script to register MeowLab global Discord Slash Commands.
 * Never hardcode secrets in this repo — pass them via environment variables:
 *
 *   PowerShell:
 *     $env:DISCORD_APP_ID="YOUR_APP_ID"
 *     $env:DISCORD_BOT_TOKEN="YOUR_BOT_TOKEN"
 *     node KFQrncrqoiwqumrcqwoinrqwrcqwoiqwrqwoicuqwcmqwoemqwmcqw/register-commands.mjs
 */

const APP_ID = (process.env.DISCORD_APP_ID || '').trim();
const BOT_TOKEN = (process.env.DISCORD_BOT_TOKEN || '').trim();

if (!APP_ID || !BOT_TOKEN) {
  console.error('Missing env vars: set DISCORD_APP_ID and DISCORD_BOT_TOKEN first.');
  process.exit(1);
}

const PRIVATE_OPT = {
  name: 'private',
  description: 'Показати відповідь лише тобі (без спаму в канал)',
  type: 5, // BOOLEAN
  required: false,
};

const COMMANDS = [
  {
    name: 'server',
    description: 'Знайти Minecraft-сервер у MeowLab і перевірити живий онлайн',
    options: [
      {
        name: 'query',
        description: 'Назва, IP або тег сервера (наприклад: hypixel, pika, skyblock)',
        type: 3,
        required: true,
      },
      PRIVATE_OPT,
    ],
  },
  {
    name: 'safe',
    description: 'Перевірити безпеку лаунчера, мода чи клієнта в базі MeowLab',
    options: [
      {
        name: 'project',
        description: 'Назва або slug проєкту (наприклад: prismlauncher, tlauncher, xmcl)',
        type: 3,
        required: true,
      },
      PRIVATE_OPT,
    ],
  },
  {
    name: 'top-servers',
    description: 'Показати список перевірених Minecraft-серверів із MeowLab',
    options: [
      {
        name: 'mode',
        description: 'Фільтр за типом входу',
        type: 3,
        required: false,
        choices: [
          { name: 'Усі сервери', value: 'all' },
          { name: 'Лише ліцензійні (Microsoft)', value: 'license' },
          { name: 'Лише без ліцензії (Піратка)', value: 'offline' },
        ],
      },
      PRIVATE_OPT,
    ],
  },
  {
    name: 'meowlab',
    description: 'Інформація про MeowLab, інструменти /tools/ та Open API',
    options: [PRIVATE_OPT],
  },
];

const res = await fetch(`https://discord.com/api/v10/applications/${encodeURIComponent(APP_ID)}/commands`, {
  method: 'PUT',
  headers: {
    Authorization: `Bot ${BOT_TOKEN}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(COMMANDS),
});

const text = await res.text();
if (!res.ok) {
  console.error(`Failed (HTTP ${res.status}):`, text);
  process.exit(1);
}

const registered = JSON.parse(text);
console.log(`Registered ${registered.length} global slash commands:`, registered.map((c) => `/${c.name}`).join(', '));
