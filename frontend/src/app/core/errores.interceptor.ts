import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { leerProblema } from './modelos';
import { NotificacionService } from './servicios/notificacion.service';

/**
 * Manejo centralizado de errores HTTP:
 *  0 / 502 / 504 -> la API no responde (no esta en ejecucion).
 *  500 / 503     -> error del servidor o de la base de datos.
 *  400 / 404 / 409 los maneja cada pantalla (errores por campo).
 */
export const erroresInterceptor: HttpInterceptorFn = (req, next) => {
  const notificaciones = inject(NotificacionService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 0 || error.status === 502 || error.status === 504) {
        notificaciones.error('No se pudo conectar con el servidor. Verifique que la API esté en ejecución.');
      } else if (error.status >= 500) {
        notificaciones.error(leerProblema(error).detail ?? 'Ocurrió un error en el servidor. Intente de nuevo.');
      }
      return throwError(() => error);
    }),
  );
};
