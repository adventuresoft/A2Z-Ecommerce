import { parseAppEnv } from './env';

describe('parseAppEnv', () => {
  it('defaults safely to development env and strips /api/v1 for API_ORIGIN', () => {
    const cfg = parseAppEnv({}, null);
    expect(cfg.APP_ENV).toBe('development');
    expect(cfg.isDevelopment).toBe(true);
    expect(cfg.API_ORIGIN).toBe('http://10.0.2.2:3001');
  });

  it('automatically syncs stale LAN IP with active Metro dev host in development', () => {
    const cfg = parseAppEnv(
      {
        EXPO_PUBLIC_APP_ENV: 'development',
        EXPO_PUBLIC_API_URL: 'http://192.168.1.106:3001/api/v1',
        EXPO_PUBLIC_WEB_URL: 'http://192.168.1.106:3000',
      },
      '192.168.1.109:8081',
    );
    expect(cfg.API_URL).toBe('http://192.168.1.109:3001/api/v1');
    expect(cfg.API_ORIGIN).toBe('http://192.168.1.109:3001');
    expect(cfg.WEB_URL).toBe('http://192.168.1.109:3000');
  });

  it('never rewrites production URLs even if a devHostUri is present', () => {
    const cfg = parseAppEnv(
      {
        EXPO_PUBLIC_APP_ENV: 'production',
        EXPO_PUBLIC_API_URL: 'https://api.atozecommerce.com/api/v1',
        EXPO_PUBLIC_WEB_URL: 'https://atozecommerce.com',
      },
      '192.168.1.109:8081',
    );
    expect(cfg.isProduction).toBe(true);
    expect(cfg.API_URL).toBe('https://api.atozecommerce.com/api/v1');
    expect(cfg.API_ORIGIN).toBe('https://api.atozecommerce.com');
  });

  it('rejects malformed URLs via Zod', () => {
    expect(() =>
      parseAppEnv(
        {
          EXPO_PUBLIC_API_URL: 'not-a-valid-url',
        },
        null,
      ),
    ).toThrow();
  });
});
