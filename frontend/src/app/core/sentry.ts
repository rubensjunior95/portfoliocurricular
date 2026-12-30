import { environment } from '../../environments/environment';

export const sentryConfig = {
  dsn: environment.sentryDsn,
  environment: environment.sentryEnvironment,
  tracesSampleRate: 0.2,
  replaysSessionSampleRate: 0.05,
  replaysOnErrorSampleRate: 1.0,
};
