import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, ElementRef, inject, input, OnInit, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { DatePipe } from '@angular/common';
import { finalize, forkJoin } from 'rxjs';
import {
  aplicarErroresServidor,
  controlInvalido,
  hoyIso,
  mensajeError,
  noFutura,
  sinEspacios,
} from '../../core/formularios';
import { Asignacion, Departamento, Empleado, leerProblema } from '../../core/modelos';
import { AsignacionService } from '../../core/servicios/asignacion.service';
import { ConfirmacionService } from '../../core/servicios/confirmacion.service';
import { DepartamentoService } from '../../core/servicios/departamento.service';
import { EmpleadoService } from '../../core/servicios/empleado.service';
import { NotificacionService } from '../../core/servicios/notificacion.service';

type CampoAsignacion = 'empleadoId' | 'departamentoId' | 'cargo' | 'fechaAsignacion';

/**
 * Asignar empleados a departamentos y consultar las asignaciones.
 * Acepta ?departamento=ID y ?empleado=ID para llegar con el filtro aplicado.
 */
@Component({
  selector: 'app-asignaciones',
  imports: [ReactiveFormsModule, RouterLink, DatePipe],
  templateUrl: './asignaciones.html',
})
export class Asignaciones implements OnInit {
  /** Parametros ?departamento= y ?empleado= de la URL. */
  readonly departamento = input<string>();
  readonly empleado = input<string>();

  private readonly asignacionService = inject(AsignacionService);
  private readonly empleadoService = inject(EmpleadoService);
  private readonly departamentoService = inject(DepartamentoService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly confirmacion = inject(ConfirmacionService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly resumen = viewChild<ElementRef<HTMLElement>>('resumen');

  protected readonly hoy = hoyIso();
  protected readonly asignaciones = signal<Asignacion[]>([]);
  protected readonly empleados = signal<Empleado[]>([]);
  protected readonly departamentos = signal<Departamento[]>([]);
  protected readonly cargando = signal(true);
  protected readonly cargandoCatalogos = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorGeneral = signal<string | null>(null);
  protected readonly hayFiltro = signal(false);

  protected readonly formulario = inject(FormBuilder).group({
    empleadoId: new FormControl<number | null>(null, Validators.required),
    departamentoId: new FormControl<number | null>(null, Validators.required),
    cargo: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, sinEspacios, Validators.minLength(2), Validators.maxLength(100)],
    }),
    fechaAsignacion: new FormControl(this.hoy, { nonNullable: true, validators: [Validators.required, noFutura] }),
  });

  protected readonly filtros = new FormGroup({
    departamento: new FormControl<number | null>(null),
    empleado: new FormControl<number | null>(null),
  });

  /** Departamentos a los que ya pertenece el empleado elegido en el formulario. */
  private readonly empleadoElegido = toSignal(this.formulario.controls.empleadoId.valueChanges, {
    initialValue: null,
  });
  protected readonly departamentosDelEmpleado = computed(() => {
    const empleado = this.empleados().find((e) => e.empleadoId === this.empleadoElegido());
    return new Set(empleado?.departamentos ?? []);
  });

  ngOnInit(): void {
    const departamentoId = this.numero(this.departamento());
    const empleadoId = this.numero(this.empleado());

    this.filtros.setValue({ departamento: departamentoId, empleado: empleadoId }, { emitEvent: false });
    this.formulario.patchValue({ departamentoId, empleadoId });
    this.hayFiltro.set(!!departamentoId || !!empleadoId);

    this.filtros.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(({ departamento, empleado }) => {
      this.hayFiltro.set(!!departamento || !!empleado);
      // La URL refleja el filtro para poder compartirla o recargarla
      this.router.navigate([], {
        queryParams: { departamento: departamento || null, empleado: empleado || null },
        replaceUrl: true,
      });
      this.cargar();
    });

    this.cargarCatalogos();
    this.cargar();
  }

  /** Empleados y departamentos para las listas desplegables. */
  private cargarCatalogos(): void {
    this.cargandoCatalogos.set(true);
    forkJoin({ empleados: this.empleadoService.listar(), departamentos: this.departamentoService.listar() })
      .pipe(finalize(() => this.cargandoCatalogos.set(false)))
      .subscribe({
        next: ({ empleados, departamentos }) => {
          this.empleados.set(empleados);
          this.departamentos.set(departamentos);
        },
        error: () => this.errorGeneral.set('No se pudieron cargar los empleados y departamentos.'),
      });
  }

  protected cargar(): void {
    const { departamento, empleado } = this.filtros.getRawValue();
    this.cargando.set(true);
    this.error.set(null);
    this.asignacionService
      .listar(departamento, empleado)
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (lista) => this.asignaciones.set(lista),
        error: () => this.error.set('No se pudieron cargar las asignaciones.'),
      });
  }

  protected quitarFiltros(): void {
    this.filtros.setValue({ departamento: null, empleado: null });
  }

  protected asignar(): void {
    if (this.guardando()) return;
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    this.guardando.set(true);
    this.errorGeneral.set(null);
    this.asignacionService
      .asignar(this.formulario.getRawValue())
      .pipe(finalize(() => this.guardando.set(false)))
      .subscribe({
        next: (a) => {
          this.notificaciones.exito(`${a.empleado} fue asignado(a) a ${a.departamento} como ${a.cargo}.`);
          this.formulario.reset({
            empleadoId: this.filtros.controls.empleado.value,
            departamentoId: this.filtros.controls.departamento.value,
            cargo: '',
            fechaAsignacion: this.hoy,
          });
          this.cargar();
          this.cargarCatalogos(); // actualiza los departamentos de cada empleado
        },
        error: (e: HttpErrorResponse) => this.mostrarErrores(e),
      });
  }

  protected async quitar(a: Asignacion): Promise<void> {
    const confirmado = await this.confirmacion.preguntar({
      titulo: 'Quitar asignación',
      mensaje: `¿Desea quitar a ${a.empleado} del departamento ${a.departamento}? El empleado y el departamento no se eliminan.`,
      textoAceptar: 'Quitar',
    });
    if (!confirmado) return;

    this.asignacionService.eliminar(a.asignacionId).subscribe({
      next: () => {
        this.notificaciones.exito(`${a.empleado} ya no está asignado(a) a ${a.departamento}.`);
        this.cargar();
        this.cargarCatalogos();
      },
      error: (e: HttpErrorResponse) => {
        if (e.status === 404) {
          this.notificaciones.info('La asignación ya había sido eliminada.');
          this.cargar();
        }
      },
    });
  }

  protected invalido(campo: CampoAsignacion): boolean {
    return controlInvalido(this.formulario.controls[campo]);
  }

  protected mensaje(campo: CampoAsignacion): string {
    return mensajeError(this.formulario.controls[campo]);
  }

  private mostrarErrores(e: HttpErrorResponse): void {
    if (e.status !== 400 && e.status !== 409) {
      this.errorGeneral.set('No se pudo registrar la asignación. Intente de nuevo.');
      return;
    }
    const problema = leerProblema(e);
    this.errorGeneral.set(problema.detail ?? 'Revise los campos marcados.');
    aplicarErroresServidor(this.formulario, problema);
    setTimeout(() => this.resumen()?.nativeElement.focus());
  }

  private numero(valor: string | undefined): number | null {
    const n = Number(valor);
    return Number.isInteger(n) && n > 0 ? n : null;
  }
}
