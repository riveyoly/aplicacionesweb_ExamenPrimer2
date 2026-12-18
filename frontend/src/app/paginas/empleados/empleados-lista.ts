import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Empleado } from '../../core/modelos';
import { ConfirmacionService } from '../../core/servicios/confirmacion.service';
import { EmpleadoService } from '../../core/servicios/empleado.service';
import { NotificacionService } from '../../core/servicios/notificacion.service';

@Component({
  selector: 'app-empleados-lista',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './empleados-lista.html',
})
export class EmpleadosLista {
  private readonly servicio = inject(EmpleadoService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly confirmacion = inject(ConfirmacionService);

  protected readonly empleados = signal<Empleado[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly busqueda = signal('');
  protected readonly filtro = new FormGroup({ texto: new FormControl('', { nonNullable: true }) });

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.servicio
      .listar(this.busqueda())
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: (lista) => this.empleados.set(lista),
        error: () => this.error.set('No se pudieron cargar los empleados.'),
      });
  }

  protected buscar(): void {
    this.busqueda.set(this.filtro.controls.texto.value.trim());
    this.cargar();
  }

  protected limpiar(): void {
    this.filtro.reset();
    this.buscar();
  }

  protected async eliminar(e: Empleado): Promise<void> {
    const nombre = `${e.nombre} ${e.apellido}`;
    const extra = e.departamentos.length
      ? ` También se quitarán sus asignaciones (${e.departamentos.join(', ')}).`
      : '';
    const confirmado = await this.confirmacion.preguntar({
      titulo: 'Eliminar empleado',
      mensaje: `¿Desea eliminar a ${nombre}?${extra}`,
      textoAceptar: 'Eliminar',
    });
    if (!confirmado) return;

    this.servicio.eliminar(e.empleadoId).subscribe({
      next: () => {
        this.notificaciones.exito(`Empleado ${nombre} eliminado.`);
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        if (err.status === 404) {
          this.notificaciones.info('El empleado ya había sido eliminado.');
          this.cargar();
        }
      },
    });
  }
}
