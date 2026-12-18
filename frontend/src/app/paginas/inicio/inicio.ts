import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize, forkJoin } from 'rxjs';
import { Departamento, Resumen } from '../../core/modelos';
import { AsignacionService } from '../../core/servicios/asignacion.service';
import { DepartamentoService } from '../../core/servicios/departamento.service';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink],
  templateUrl: './inicio.html',
  styleUrl: './inicio.css',
})
export class Inicio {
  private readonly departamentoService = inject(DepartamentoService);
  private readonly asignacionService = inject(AsignacionService);

  protected readonly resumen = signal<Resumen | null>(null);
  protected readonly departamentos = signal<Departamento[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);

  /** Departamentos ordenados de mayor a menor cantidad de empleados. */
  protected readonly distribucion = computed(() =>
    [...this.departamentos()].sort((a, b) => b.totalEmpleados - a.totalEmpleados),
  );
  private readonly maximo = computed(() =>
    Math.max(1, ...this.departamentos().map((d) => d.totalEmpleados)),
  );

  constructor() {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      resumen: this.asignacionService.resumen(),
      departamentos: this.departamentoService.listar(),
    })
      .pipe(finalize(() => this.cargando.set(false)))
      .subscribe({
        next: ({ resumen, departamentos }) => {
          this.resumen.set(resumen);
          this.departamentos.set(departamentos);
        },
        error: () => this.error.set('No se pudo cargar el resumen del sistema.'),
      });
  }

  protected ancho(departamento: Departamento): number {
    return Math.round((departamento.totalEmpleados / this.maximo()) * 100);
  }
}
