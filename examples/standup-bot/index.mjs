#!/usr/bin/env node
/**
 * Standup digest bot.
 *
 * Run it from cron once a morning. It posts the prompt; your team answers in
 * the channel and the bot posts what it collected in the evening.
 */
import { ConnectBot } from '../../sdk/ccconnect.mjs';

const bot = new ConnectBot({
  url: process.env.CC_CONNECT_URL,
  token: process.env.CC_CONNECT_TOKEN,
  room: process.env.CC_CONNECT_ROOM || 'standup'
});

const morning = [
  '**Standup** — reply in one message:',
  '1. What moved yesterday?',
  '2. What is next today?',
  '3. Anything blocked?'
].join('\n');

const evening = process.env.STANDUP_DIGEST;

try {
  const text = evening || morning;
  const result = await bot.post(text);
  console.log(`Posted standup prompt to #${result.room}`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
