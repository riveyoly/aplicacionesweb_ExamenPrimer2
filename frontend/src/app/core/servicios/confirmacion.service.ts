import { Injectable, signal } from '@angular/core';

export interface Pregunta {
  titulo: string;
  mensaje: string;
  textoAceptar: string;
}

/**
 * Dialogo de confirmacion antes de eliminar.
 * Uso:  if (await confirmacion.preguntar({...})) { ... }
 */
@Injectable({ providedIn: 'root' })
export class ConfirmacionService {
  private resolver: ((respuesta: boolean) => void) | null = null;
  private readonly _pregunta = signal<Pregunta | null>(null);
  readonly pregunta = this._pregunta.asReadonly();

  preguntar(pregunta: Pregunta): Promise<boolean> {
    this.responder(false); // si habia otra pregunta abierta, se cancela
    this._pregunta.set(pregunta);
    return new Promise((resolver) => (this.resolver = resolver));
  }

  responder(respuesta: boolean): void {
    const resolver = this.resolver;
    this.resolver = null;
    this._pregunta.set(null);
    resolver?.(respuesta);
  }
}
