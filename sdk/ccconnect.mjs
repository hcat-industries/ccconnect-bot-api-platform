/**
 * Minimal Connect bot client. No dependencies, Node 18+ or any fetch-capable runtime.
 */
export class ConnectBot {
  constructor({ url, token, room = 'general', retries = 2 } = {}) {
    if (!url || !token) throw new Error('url and token are required');
    this.base = String(url).replace(/\/$/, '');
    this.token = token;
    this.room = room;
    this.retries = retries;
  }

  get endpoint() {
    return `${this.base}/api/public/connect/bot/${this.token}`;
  }

  async #call(method, body) {
    let lastError;
    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        const response = await fetch(this.endpoint, {
          method,
          headers: body ? { 'Content-Type': 'application/json' } : undefined,
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(10000)
        });
        const data = await response.json().catch(() => ({}));
        if (response.ok) return data;
        if (response.status < 500 && response.status !== 429) {
          throw new Error(data.error || `Connect returned ${response.status}`);
        }
        lastError = new Error(data.error || `Connect returned ${response.status}`);
      } catch (error) {
        lastError = error;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
    throw lastError;
  }

  info() {
    return this.#call('GET');
  }

  rooms() {
    return this.info().then((data) => data.rooms || []);
  }

  post(text, room = this.room) {
    return this.#call('POST', { room, text: String(text).slice(0, 8000) });
  }
}

export default ConnectBot;
