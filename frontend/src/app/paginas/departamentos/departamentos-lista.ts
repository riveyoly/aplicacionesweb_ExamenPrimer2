import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { Departamento } from '../../core/modelos';
import { ConfirmacionService } from '../../core/servicios/confirmacion.service';
import { DepartamentoService } from '../../core/servicios/departamento.service';
import { NotificacionService } from '../../core/servicios/notificacion.service';

@Component({
  selector: 'app-departamentos-lista',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './departamentos-lista.html',
})
export class DepartamentosLista {
  private readonly servicio = inject(DepartamentoService);
  private readonly notificaciones = inject(NotificacionService);
  private readonly confirmacion = inject(ConfirmacionService);

  protected readonly departamentos = signal<Departamento[]>([]);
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
        next: (lista) => this.departamentos.set(lista),
        error: () => this.error.set('No se pudieron cargar los departamentos.'),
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

  protected async eliminar(d: Departamento): Promise<void> {
    const extra = d.totalEmpleados
      ? ` También se quitarán sus ${d.totalEmpleados} asignación(es); los empleados no se eliminan.`
      : '';
    const confirmado = await this.confirmacion.preguntar({
      titulo: 'Eliminar departamento',
      mensaje: `¿Desea eliminar el departamento "${d.nombre}"?${extra}`,
      textoAceptar: 'Eliminar',
    });
    if (!confirmado) return;

    this.servicio.eliminar(d.departamentoId).subscribe({
      next: () => {
        this.notificaciones.exito(`Departamento "${d.nombre}" eliminado.`);
        this.cargar();
      },
      error: (e: HttpErrorResponse) => {
        if (e.status === 404) {
          this.notificaciones.info('El departamento ya había sido eliminado.');
          this.cargar();
        }
      },
    });
  }
}
