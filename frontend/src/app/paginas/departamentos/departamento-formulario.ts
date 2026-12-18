import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, ElementRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CampoFormulario } from '../../compartido/campo-formulario';
import { aplicarErroresServidor, DefinicionCampo, Patrones, sinEspacios } from '../../core/formularios';
import { DepartamentoDatos, leerProblema } from '../../core/modelos';
import { DepartamentoService } from '../../core/servicios/departamento.service';
import { NotificacionService } from '../../core/servicios/notificacion.service';

/** Crear (/departamentos/nuevo) o editar (/departamentos/:id/editar) un departamento. */
@Component({
  selector: 'app-departamento-formulario',
  imports: [ReactiveFormsModule, RouterLink, CampoFormulario],
  templateUrl: './departamento-formulario.html',
})
export class DepartamentoFormulario implements OnInit {
  /** Parametro :id de la ruta (solo al editar). */
  readonly id = input<string>();

  private readonly servicio = inject(DepartamentoService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly router = inject(Router);
  private readonly resumen = viewChild<ElementRef<HTMLElement>>('resumen');

  protected readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, sinEspacios, Validators.minLength(2), Validators.maxLength(100)]],
    ubicacion: ['', [Validators.required, sinEspacios, Validators.minLength(3), Validators.maxLength(150)]],
    jefeDepartamento: [
      '',
      [Validators.required, sinEspacios, Validators.minLength(3), Validators.maxLength(150), Validators.pattern(Patrones.letras)],
    ],
    extension: ['', [Validators.required, Validators.pattern(Patrones.extension)]],
  });

  protected readonly campos: (DefinicionCampo & { nombre: keyof DepartamentoDatos })[] = [
    { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', ayuda: 'Ejemplo: Recursos Humanos.', max: 100 },
    { nombre: 'ubicacion', etiqueta: 'Ubicación', tipo: 'text', ayuda: 'Edificio, piso u oficina.', max: 150 },
    {
      nombre: 'jefeDepartamento',
      etiqueta: 'Jefe de departamento',
      tipo: 'text',
      ayuda: 'Nombre de la persona a cargo.',
      max: 150,
      autocompletar: 'name',
      mensajePatron: 'Solo se admiten letras y espacios.',
    },
    {
      nombre: 'extension',
      etiqueta: 'Extensión',
      tipo: 'text',
      ayuda: 'Extensión telefónica interna, de 2 a 6 dígitos.',
      max: 6,
      modoTeclado: 'numeric',
      mensajePatron: 'La extensión debe tener de 2 a 6 dígitos.',
    },
  ];

  protected readonly esEdicion = computed(() => !!this.id());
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
        next: (d) =>
          this.formulario.setValue({
            nombre: d.nombre,
            ubicacion: d.ubicacion,
            jefeDepartamento: d.jefeDepartamento,
            extension: d.extension,
          }),
        error: (e: HttpErrorResponse) => {
          if (e.status === 404) {
            this.notificaciones.error('El departamento que intenta editar no existe.');
            this.router.navigate(['/departamentos']);
          } else {
            this.errorGeneral.set('No se pudo cargar el departamento.');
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
      next: (d) => {
        this.notificaciones.exito(`Departamento "${d.nombre}" ${id ? 'actualizado' : 'registrado'}.`);
        this.router.navigate(['/departamentos']);
      },
      error: (e: HttpErrorResponse) => this.mostrarErrores(e),
    });
  }

  /** 400 y 409: marca cada campo con el mensaje que devolvio la API. */
  private mostrarErrores(e: HttpErrorResponse): void {
    if (e.status === 404) {
      this.notificaciones.error('El departamento ya no existe.');
      this.router.navigate(['/departamentos']);
      return;
    }
    if (e.status !== 400 && e.status !== 409) {
      this.errorGeneral.set('No se pudo guardar el departamento. Intente de nuevo.');
      return;
    }
    const problema = leerProblema(e);
    this.errorGeneral.set(problema.detail ?? 'Revise los campos marcados.');
    aplicarErroresServidor(this.formulario, problema);
    setTimeout(() => this.resumen()?.nativeElement.focus());
  }

  private idNumerico(): number | null {
    const id = Number(this.id());
    return Number.isInteger(id) && id > 0 ? id : null;
  }
}
