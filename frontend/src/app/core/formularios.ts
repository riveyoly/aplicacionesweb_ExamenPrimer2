import { AbstractControl, FormGroup, ValidationErrors } from '@angular/forms';
import { erroresDeCampo, Problema } from './modelos';

/** Descripcion de un campo de texto de un formulario. */
export interface DefinicionCampo {
  nombre: string;
  etiqueta: string;
  tipo: 'text' | 'email' | 'tel';
  ayuda: string;
  max: number;
  autocompletar?: string;
  modoTeclado?: 'numeric' | 'tel' | 'email';
  mensajePatron?: string;
}

/** Patrones de validacion (los mismos que valida la API y la base de datos). */
export const Patrones = {
  letras: /^[\p{L} .'-]+$/u,
  extension: /^[0-9]{2,6}$/,
  email: /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
  telefono: /^\+?[0-9][0-9 -]{5,17}[0-9]$/,
};

/** Obligatorio que ademas rechaza un texto formado solo por espacios. */
export function sinEspacios(control: AbstractControl): ValidationErrors | null {
  const valor = control.value;
  return typeof valor === 'string' && valor.length > 0 && valor.trim() === '' ? { required: true } : null;
}

/** La fecha (AAAA-MM-DD) no puede ser posterior a hoy. */
export function noFutura(control: AbstractControl): ValidationErrors | null {
  const valor = control.value as string | null;
  return valor && valor > hoyIso() ? { fechaFutura: true } : null;
}

/** Fecha de hoy en formato AAAA-MM-DD (hora local). */
export function hoyIso(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

/** Mensaje en espanol para el primer error de un control. */
export function mensajeError(control: AbstractControl, mensajePatron = 'El formato no es válido.'): string {
  const e = control.errors;
  if (!e) return '';
  if (e['servidor']) return e['servidor'];
  if (e['required']) return 'Este campo es obligatorio.';
  if (e['minlength']) return `Debe tener al menos ${e['minlength'].requiredLength} caracteres.`;
  if (e['maxlength']) return `Admite hasta ${e['maxlength'].requiredLength} caracteres.`;
  if (e['pattern']) return mensajePatron;
  if (e['fechaFutura']) return 'La fecha no puede ser futura.';
  return 'El valor no es válido.';
}

export function controlInvalido(control: AbstractControl): boolean {
  return control.invalid && (control.touched || control.dirty);
}

/** Marca cada campo del formulario con el mensaje que devolvio la API (400 / 409). */
export function aplicarErroresServidor(formulario: FormGroup, problema: Problema): void {
  for (const [nombre, control] of Object.entries(formulario.controls)) {
    const errores = erroresDeCampo(problema, nombre);
    if (errores.length) {
      control.setErrors({ servidor: errores[0] });
      control.markAsTouched();
    }
  }
}
