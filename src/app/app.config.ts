import { ApplicationConfig, DEFAULT_CURRENCY_CODE, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    // Change to your currency, e.g. 'INR', 'EUR'.
    { provide: DEFAULT_CURRENCY_CODE, useValue: 'USD' },
  ],
};
