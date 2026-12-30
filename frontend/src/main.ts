import { bootstrapApplication } from '@angular/platform-browser';
import * as Sentry from '@sentry/angular';
import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import { sentryConfig } from './app/core/sentry';

if (sentryConfig.dsn) {
  Sentry.init({
    dsn: sentryConfig.dsn,
    environment: sentryConfig.environment,
    integrations: [
      Sentry.browserTracingIntegration(),
      Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
    ],
    tracesSampleRate: sentryConfig.tracesSampleRate,
    tracePropagationTargets: ['localhost', /^https:\/\/portfolio-curricular-api\.onrender\.com\/api/],
    replaysSessionSampleRate: sentryConfig.replaysSessionSampleRate,
    replaysOnErrorSampleRate: sentryConfig.replaysOnErrorSampleRate,
  });
}

bootstrapApplication(AppComponent, appConfig).catch((err) => console.error(err));
