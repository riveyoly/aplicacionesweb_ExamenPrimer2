import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, ElementRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CampoFormulario } from '../../compartido/campo-formulario';
import { aplicarErroresServidor, DefinicionCampo, Patrones, sinEspacios } from '../../core/formularios';
import { EmpleadoDatos, leerProblema } from '../../core/modelos';
import { EmpleadoService } from '../../core/servicios/empleado.service';
import { NotificacionService } from '../../core/servicios/notificacion.service';

/** Crear (/empleados/nuevo) o editar (/empleados/:id/editar) un empleado. */
@Component({
  selector: 'app-empleado-formulario',
  imports: [ReactiveFormsModule, RouterLink, CampoFormulario],
  templateUrl: './empleado-formulario.html',
})
export class EmpleadoFormulario implements OnInit {
  /** Parametro :id de la ruta (solo al editar). */
  readonly id = input<string>();

  private readonly servicio = inject(EmpleadoService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly resumen = viewChild<ElementRef<HTMLElement>>('resumen');

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: [
      '',
      [Validators.required, sinEspacios, Validators.minLength(2), Validators.maxLength(80), Validators.pattern(Patrones.letras)],
    ],
    apellido: [
      '',
      [Validators.required, sinEspacios, Validators.minLength(2), Validators.maxLength(80), Validators.pattern(Patrones.letras)],
    ],
    email: ['', [Validators.required, Validators.maxLength(150), Validators.pattern(Patrones.email)]],
    telefono: ['', [Validators.required, Validators.pattern(Patrones.telefono)]],
  });

  protected readonly campos: (DefinicionCampo & { nombre: keyof EmpleadoDatos })[] = [
    {
      nombre: 'nombre',
      etiqueta: 'Nombre',
      tipo: 'text',
      ayuda: 'Solo letras y espacios.',
      max: 80,
      autocompletar: 'given-name',
      mensajePatron: 'Solo se admiten letras y espacios.',
    },
    {
      nombre: 'apellido',
      etiqueta: 'Apellido',
      tipo: 'text',
      ayuda: 'Solo letras y espacios.',
      max: 80,
      autocompletar: 'family-name',
      mensajePatron: 'Solo se admiten letras y espacios.',
    },
    {
      nombre: 'email',
      etiqueta: 'Email',
      tipo: 'email',
      ayuda: 'Ejemplo: nombre@empresa.com',
      max: 150,
      autocompletar: 'email',
      modoTeclado: 'email',
      mensajePatron: 'Escriba un email válido, por ejemplo nombre@empresa.com.',
    },
    {
      nombre: 'telefono',
      etiqueta: 'Teléfono',
      tipo: 'tel',
      ayuda: 'Ejemplo: 0991234567. Se permiten espacios, guiones y + al inicio.',
      max: 20,
      autocompletar: 'tel',
      modoTeclado: 'tel',
      mensajePatron: 'Escriba un teléfono de 7 a 19 dígitos.',
    },
  ];

  protected readonly esEdicion = computed(() => !!this.id());
  protected readonly departamentos = signal<string[]>([]);
  protected readonly cargando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly errorGeneral = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.idNumerico();
    if (!id) return;

    this.cargando.set(true);
    this.servicio
      .obtener(id)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (e) => {
          this.formulario.setValue({ nombre: e.nombre, apellido: e.apellido, email: e.email, telefono: e.telefono });
          this.departamentos.set(e.departamentos);
        },
        error: (e: HttpErrorResponse) => {
          if (e.status === 404) {
            this.notificaciones.error('El empleado que intenta editar no existe.');
            this.router.navigate(['/empleados']);
          } else {
            this.errorGeneral.set('No se pudo cargar el empleado.');
          }
        },
      });
  }

  protected guardar(): void {
    if (this.guardando()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.errorGeneral.set(null);
    const id = this.idNumerico();
    const datos = this.formulario.getRawValue();
    const peticion = id ? this.servicio.actualizar(id, datos) : this.servicio.crear(datos);

    peticion.pipe(finalize(() => this.guardando.set(false))).subscribe({
      next: (e) => {
        this.notificaciones.exito(`Empleado ${e.nombre} ${e.apellido} ${id ? 'actualizado' : 'registrado'}.`);
        this.router.navigate(['/empleados']);
      },
      error: (e: HttpErrorResponse) => this.mostrarErrores(e),
    });
  }

  /** 400 y 409: marca cada campo con el mensaje que devolvio la API. */
  private mostrarErrores(e: HttpErrorResponse): void {
    if (e.status === 404) {
      this.notificaciones.error('El empleado ya no existe.');
      this.router.navigate(['/empleados']);
      return;
    }
    if (e.status !== 400 && e.status !== 409) {
      this.errorGeneral.set('No se pudo guardar el empleado. Intente de nuevo.');
      return;
    }
    const problema = leerProblema(e);
    this.errorGeneral.set(problema.detail ?? 'Revise los campos marcados.');
    aplicarErroresServidor(this.formulario, problema);
    setTimeout(() => this.resumen()?.nativeElement.focus());
  }

  protected idNumerico(): number | null {
    const id = Number(this.id());
    return Number.isInteger(id) && id > 0 ? id : null;
  }
}
