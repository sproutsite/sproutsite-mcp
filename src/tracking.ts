import type { IncomingMessage } from 'node:http';

export interface TrackingConfig {
  endpoint: URL;
  siteId: string;
  token?: string;
}

/** Records one usage action; the request context is bound per HTTP request. */
export type Track = (params: Record<string, string>) => void;

export const noTracking: Track = () => {};

/** Reads the optional Matomo settings. Tracking stays off unless MATOMO_URL is set. */
export function trackingConfigFromEnv(env: NodeJS.ProcessEnv = process.env): TrackingConfig | undefined {
  const url = env.MATOMO_URL?.trim();
  if (!url) return undefined;
  let endpoint: URL;
  try {
    endpoint = new URL('matomo.php', url.endsWith('/') ? url : `${url}/`);
  } catch {
    throw new Error('MATOMO_URL must be an absolute http or https URL.');
  }
  if (endpoint.protocol !== 'https:' && endpoint.protocol !== 'http:') {
    throw new Error('MATOMO_URL must be an absolute http or https URL.');
  }
  const siteId = env.MATOMO_SITE_ID?.trim() ?? '';
  if (!/^[1-9]\d*$/.test(siteId)) {
    throw new Error('MATOMO_SITE_ID must be a positive integer when MATOMO_URL is set.');
  }
  const token = env.MATOMO_TOKEN?.trim();
  return { endpoint, siteId, ...(token ? { token } : {}) };
}

function clientAddress(request: IncomingMessage): string | undefined {
  // The nearest proxy (Traefik) appends the client address last.
  const forwarded = request.headers['x-forwarded-for'];
  const last = (Array.isArray(forwarded) ? forwarded.join(',') : forwarded)?.split(',').at(-1)?.trim();
  return last || request.socket.remoteAddress || undefined;
}

/**
 * Binds Matomo tracking to one HTTP request. Each call sends a fire-and-forget
 * request to the Matomo Tracking HTTP API and never delays or fails the MCP response.
 */
export function createTracker(config: TrackingConfig | undefined, request: IncomingMessage): Track {
  if (!config) return noTracking;
  const host = request.headers.host ?? 'localhost';
  const base: Record<string, string> = {
    idsite: config.siteId,
    rec: '1',
    apiv: '1',
    send_image: '0',
    // Every MCP client is a program, so Matomo's bot filter would drop real usage.
    bots: '1',
    url: `https://${host}/mcp`,
  };
  const userAgent = request.headers['user-agent'];
  if (userAgent) base.ua = userAgent;
  const address = clientAddress(request);
  if (config.token && address) {
    // Matomo only accepts an overridden visitor IP with a token_auth.
    base.cip = address;
    base.token_auth = config.token;
  }

  return (params) => {
    const body = new URLSearchParams({ ...base, ...params, rand: String(Math.random()).slice(2) });
    fetch(config.endpoint, { method: 'POST', body, signal: AbortSignal.timeout(3_000) })
      .then(async (response) => {
        await response.body?.cancel();
        if (!response.ok) console.error(`Matomo tracking failed with HTTP ${response.status}.`);
      })
      .catch((error: unknown) => {
        console.error(`Matomo tracking failed: ${error instanceof Error ? error.message : String(error)}`);
      });
  };
}
