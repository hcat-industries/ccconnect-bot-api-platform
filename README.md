# CCconnect Bot API platform

One HTTP endpoint to put anything into CoolCloud Connect: a build result, a GitHub event, an incident, a nightly report.

Bots are installed per **workspace** (Defence, Public sector, a customer team), get their own token, and can be published to the Connect bot catalogue so other teams can download them.

## How it works

1. In CoolCloud, open **Connect → Bots**.
2. Install a bot from the app store, or create one.
3. Copy the token. It looks like `ccb_…` and only grants posting into Connect.
4. POST JSON to the endpoint.

```bash
curl -X POST "https://your-cloud.example/api/public/connect/bot/$CC_CONNECT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"room":"general","text":"Build #42 passed on main"}'
```

That is the whole API. There is no OAuth dance and no SDK to install first.

## API reference

### `GET /api/public/connect/bot/:token`

Discovery for your bot. Returns its identity, workspace and the channels in that workspace.

```json
{ "bot": { "name": "GitHub", "username": "github" }, "workspace": "0b6c…", "rooms": ["general", "engineering"] }
```

### `POST /api/public/connect/bot/:token`

| field | type | notes |
| --- | --- | --- |
| `room` | string | Channel name without `#`. Defaults to `general`. |
| `text` | string | Up to 8000 characters. `message` is accepted too. |

Responses: `200 {ok, id, room}`, `401` unknown or disabled token, `429` more than 60 posts a minute, `400` missing text.

Messages arrive as the bot's username, are readable by everyone in the channel, and trigger the same realtime updates and notifications as a human message.

## Examples in this repo

| path | what it does |
| --- | --- |
| `examples/github-bot/notify.mjs` | Posts pushes, pull requests and releases from a GitHub Action. |
| `examples/github-bot/connect-notify.yml` | Drop-in workflow for `.github/workflows/`. |
| `examples/standup-bot/index.mjs` | Collects standup notes and posts one digest. |
| `sdk/ccconnect.mjs` | A 60-line client with retries, no dependencies. |

## The GitHub bot

Add the token as a repository secret named `CC_CONNECT_TOKEN` and the URL as `CC_CONNECT_URL`, then copy `examples/github-bot/connect-notify.yml` into `.github/workflows/`.

```yaml
- uses: actions/checkout@v4
- run: node examples/github-bot/notify.mjs
  env:
    CC_CONNECT_URL: ${{ secrets.CC_CONNECT_URL }}
    CC_CONNECT_TOKEN: ${{ secrets.CC_CONNECT_TOKEN }}
    CC_CONNECT_ROOM: engineering
```

## Using the SDK

```js
import { ConnectBot } from './sdk/ccconnect.mjs';

const bot = new ConnectBot({ url: process.env.CC_CONNECT_URL, token: process.env.CC_CONNECT_TOKEN });
await bot.post('Deploy finished in 94s', 'engineering');
```

## Publishing a bot

A bot is publishable when it is useful to someone outside your team:

1. Install or create it in Connect → Bots.
2. Write a short description of what it posts and which channel it expects.
3. Press **Publish**. It appears in the public catalogue at `GET /api/public/connect/bots`.

Published bots share a name, description and icon only. Every installation still gets its own token and never sees the publisher's.

## Built-in catalogue

GitHub · Build monitor · Incident desk · Standup · Translator · Uptime watcher

All six are installable from the app store inside Connect and post through this same endpoint.

## Workspaces

Connect is multi-tenant by workspace. Each workspace has its own channels, bots and members, so a defence team, a public-sector team and a customer team can share one server without sharing a room list. A bot token belongs to one workspace.

## Security

- Tokens are bearer secrets: keep them in CI secrets, never in a repository.
- The endpoint only writes a message. It cannot read history, list users or change settings.
- Rotate from Connect → Bots → Token; the old token stops working immediately.
- Rate limit: 60 posts per minute per bot.

## Licence

MIT.
