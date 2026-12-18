import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Asignacion, AsignacionDatos, Resumen } from '../modelos';

/** Asignaciones de empleados a departamentos (/api/asignaciones) y resumen general. */
@Injectable({ providedIn: 'root' })
export class AsignacionService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/asignaciones';

  /** Los dos filtros son opcionales. */
  listar(departamentoId: number | null = null, empleadoId: number | null = null) {
    let params = new HttpParams();
    if (departamentoId) params = params.set('departamentoId', departamentoId);
    if (empleadoId) params = params.set('empleadoId', empleadoId);
    return this.http.get<Asignacion[]>(this.url, { params });
  }

  asignar(datos: AsignacionDatos) {
    return this.http.post<Asignacion>(this.url, datos);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  resumen() {
    return this.http.get<Resumen>('/api/resumen');
  }
}
