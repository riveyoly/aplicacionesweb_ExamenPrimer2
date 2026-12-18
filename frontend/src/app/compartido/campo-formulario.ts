import { Component, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { controlInvalido, DefinicionCampo, mensajeError } from '../core/formularios';

/** Campo de texto con etiqueta, ayuda y mensaje de error accesibles (Bootstrap). */
@Component({
  selector: 'app-campo',
  imports: [ReactiveFormsModule],
  template: `
    <label [for]="def().nombre" class="form-label">{{ def().etiqueta }}</label>
    <input
      [id]="def().nombre"
      [type]="def().tipo"
      class="form-control"
      [formControl]="control()"
      [attr.autocomplete]="def().autocompletar ?? 'off'"
      [attr.maxlength]="def().max"
      [attr.inputmode]="def().modoTeclado ?? null"
      [class.is-invalid]="invalido()"
      [class.is-valid]="valido()"
      [attr.aria-invalid]="invalido()"
      [attr.aria-describedby]="def().nombre + '-ayuda ' + def().nombre + '-error'"
      required
    />
    <div [id]="def().nombre + '-ayuda'" class="form-text">{{ def().ayuda }}</div>
    <div [id]="def().nombre + '-error'" class="invalid-feedback">
      {{ invalido() ? mensaje() : '' }}
    </div>
  `,
})
export class CampoFormulario {
  readonly control = input.required<FormControl<string>>();
  readonly def = input.required<DefinicionCampo>();

  protected invalido(): boolean {
    return controlInvalido(this.control());
  }

  protected valido(): boolean {
    return this.control().valid && this.control().dirty;
  }

  protected mensaje(): string {
    return mensajeError(this.control(), this.def().mensajePatron);
  }
}
