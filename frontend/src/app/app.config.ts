import { APP_INITIALIZER, ApplicationConfig, ErrorHandler } from '@angular/core';
import { provideClientHydration } from '@angular/platform-browser';
import { provideRouter, Router, withInMemoryScrolling, withViewTransitions } from '@angular/router';
import * as Sentry from '@sentry/angular';
import { routes } from './app.routes';

const sentryProviders =
  typeof window === 'undefined'
    ? []
    : [
        { provide: ErrorHandler, useValue: Sentry.createErrorHandler() },
        { provide: Sentry.TraceService, deps: [Router] },
        {
          provide: APP_INITIALIZER,
          useFactory: () => () => undefined,
          deps: [Sentry.TraceService],
          multi: true,
        },
      ];

export const appConfig: ApplicationConfig = {
  providers: [
    provideClientHydration(),
    provideRouter(
      routes,
      withViewTransitions(),
      withInMemoryScrolling({ anchorScrolling: 'enabled', scrollPositionRestoration: 'top' }),
    ),
    ...sentryProviders,
  ],
};
