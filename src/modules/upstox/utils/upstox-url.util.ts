import { UPSTOX_AUTH_DIALOG_PATH } from '../constants/upstox.constants';
import { UpstoxConfig } from '../interfaces/upstox-config.interface';

export function buildUpstoxLoginUrl(config: UpstoxConfig, state?: string): string {
  const url = new URL(UPSTOX_AUTH_DIALOG_PATH, config.baseUrl);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', config.apiKey);
  url.searchParams.set('redirect_uri', config.redirectUri);

  if (state) {
    url.searchParams.set('state', state);
  }

  return url.toString();
}
