import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
  provideZoneChangeDetection,
} from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';

import { routes } from './app.routes';
import { erroresInterceptor } from './core/errores.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true }),
    // withComponentInputBinding: los parametros de la ruta (:id, ?departamento=)
    // llegan a los componentes como input()
    provideRouter(routes, withComponentInputBinding()),
    provideHttpClient(withInterceptors([erroresInterceptor])),
  ],
};
