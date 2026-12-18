import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmacionService } from '../core/servicios/confirmacion.service';

/** Ventana modal de confirmacion (Bootstrap) controlada por ConfirmacionService. */
@Component({
  selector: 'app-dialogo-confirmacion',
  host: { '(document:keydown.escape)': 'cancelar()' },
  template: `
    @if (servicio.pregunta(); as pregunta) {
      <div
        class="modal d-block"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialogo-titulo"
        aria-describedby="dialogo-mensaje"
        (click)="cancelar()"
      >
        <div class="modal-dialog modal-dialog-centered" (click)="$event.stopPropagation()">
          <div class="modal-content border-0 shadow">
            <div class="modal-header">
              <h2 id="dialogo-titulo" class="modal-title h5">{{ pregunta.titulo }}</h2>
              <button type="button" class="btn-close" aria-label="Cerrar" (click)="cancelar()"></button>
            </div>
            <div class="modal-body">
              <p id="dialogo-mensaje" class="mb-0">{{ pregunta.mensaje }}</p>
            </div>
            <div class="modal-footer">
              <button #botonCancelar type="button" class="btn btn-outline-secondary" (click)="cancelar()">
                Cancelar
              </button>
              <button type="button" class="btn btn-danger" (click)="servicio.responder(true)">
                {{ pregunta.textoAceptar }}
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-backdrop show"></div>
    }
  `,
})
export class DialogoConfirmacion {
  protected readonly servicio = inject(ConfirmacionService);
  private readonly botonCancelar = viewChild<ElementRef<HTMLButtonElement>>('botonCancelar');

  constructor() {
    // Al abrirse, el foco va al boton "Cancelar" (la opcion segura)
    effect(() => this.botonCancelar()?.nativeElement.focus());
  }

  protected cancelar(): void {
    if (this.servicio.pregunta()) this.servicio.responder(false);
  }
}
