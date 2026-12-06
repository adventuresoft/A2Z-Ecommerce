import { NativeModules } from 'react-native';
import Constants from 'expo-constants';
import { z } from 'zod';

const PRIVATE_IPV4_RE =
  /^(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/;
const LOCAL_DEV_HOST_RE =
  /^(?:localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})$/i;
const HTTP_URL_PARTS_RE = /^(http:\/\/)([^/:]+)(:\d+)?(\/.*)?$/i;

const envSchema = z.object({
  APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  API_URL: z.string().url().default('http://10.0.2.2:3001/api/v1'),
  WEB_URL: z.string().url().default('http://10.0.2.2:3000'),
  SENTRY_DSN: z.string().optional().default(''),
  POSTHOG_KEY: z.string().optional().default(''),
  POSTHOG_HOST: z.string().url().default('https://us.i.posthog.com'),
});

export type AppEnvironmentConfig = z.infer<typeof envSchema> & {
  API_ORIGIN: string;
  isProduction: boolean;
  isStaging: boolean;
  isDevelopment: boolean;
};

/**
 * Expo's Babel plugin only statically inlines direct `process.env.EXPO_PUBLIC_*` reads.
 * Reading them via a dynamic `source[key]` parameter leaves them undefined on physical devices.
 */
function readBundledEnv(): Record<string, string | undefined> {
  return {
    APP_ENV: process.env.EXPO_PUBLIC_APP_ENV || process.env.APP_ENV,
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
    EXPO_PUBLIC_WEB_URL: process.env.EXPO_PUBLIC_WEB_URL,
    EXPO_PUBLIC_SENTRY_DSN: process.env.EXPO_PUBLIC_SENTRY_DSN,
    EXPO_PUBLIC_POSTHOG_KEY: process.env.EXPO_PUBLIC_POSTHOG_KEY,
    EXPO_PUBLIC_POSTHOG_HOST: process.env.EXPO_PUBLIC_POSTHOG_HOST,
  };
}

function extractPrivateIpv4Host(rawUri?: string | null): string | null {
  if (!rawUri) return null;
  const withoutScheme = rawUri.trim().replace(/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//, '');
  const hostPort = withoutScheme.split('/')[0] ?? '';
  const host = hostPort.split(':')[0] ?? '';
  return PRIVATE_IPV4_RE.test(host) ? host : null;
}

function readRuntimeMetroHostUri(): string | null {
  const sourceCodeScriptUrl = (
    NativeModules as Record<string, { scriptURL?: string } | undefined> | undefined
  )?.SourceCode?.scriptURL;

  return (
    Constants.expoConfig?.hostUri ??
    Constants.experienceUrl ??
    sourceCodeScriptUrl ??
    null
  );
}

function syncDevUrlHost(rawUrl: string, liveLanHost: string | null): string {
  if (!liveLanHost) return rawUrl;
  const match = HTTP_URL_PARTS_RE.exec(rawUrl.trim());
  if (!match) return rawUrl;
  const [, protocol, currentHost, port = '', path = ''] = match;
  if (!currentHost || !LOCAL_DEV_HOST_RE.test(currentHost) || currentHost === liveLanHost) {
    return rawUrl;
  }
  return `${protocol}${liveLanHost}${port}${path}`;
}

export function parseAppEnv(
  source: Record<string, string | undefined> = readBundledEnv(),
  devHostUri: string | null = readRuntimeMetroHostUri(),
): AppEnvironmentConfig {
  const rawAppEnv = source.EXPO_PUBLIC_APP_ENV || source.APP_ENV || 'development';
  const rawApiUrl = source.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:3001/api/v1';
  const rawWebUrl = source.EXPO_PUBLIC_WEB_URL || 'http://10.0.2.2:3000';

  const liveLanHost = rawAppEnv === 'development' ? extractPrivateIpv4Host(devHostUri) : null;

  const parsed = envSchema.parse({
    APP_ENV: rawAppEnv,
    API_URL: syncDevUrlHost(rawApiUrl, liveLanHost),
    WEB_URL: syncDevUrlHost(rawWebUrl, liveLanHost),
    SENTRY_DSN: source.EXPO_PUBLIC_SENTRY_DSN || '',
    POSTHOG_KEY: source.EXPO_PUBLIC_POSTHOG_KEY || '',
    POSTHOG_HOST: source.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com',
  });

  const apiOrigin = parsed.API_URL.replace(/\/api\/v1\/?$/i, '').replace(/\/+$/, '');

  return {
    ...parsed,
    API_ORIGIN: apiOrigin,
    isProduction: parsed.APP_ENV === 'production',
    isStaging: parsed.APP_ENV === 'staging',
    isDevelopment: parsed.APP_ENV === 'development',
  };
}

export const env: AppEnvironmentConfig = parseAppEnv();
