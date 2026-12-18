import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Empleado, EmpleadoDatos } from '../modelos';

/** CRUD de empleados contra la API (/api/empleados). */
@Injectable({ providedIn: 'root' })
export class EmpleadoService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/empleados';

  listar(buscar = '') {
    const params = buscar.trim() ? new HttpParams().set('buscar', buscar.trim()) : undefined;
    return this.http.get<Empleado[]>(this.url, { params });
  }

  obtener(id: number) {
    return this.http.get<Empleado>(`${this.url}/${id}`);
  }

  crear(datos: EmpleadoDatos) {
    return this.http.post<Empleado>(this.url, datos);
  }

  actualizar(id: number, datos: EmpleadoDatos) {
    return this.http.put<Empleado>(`${this.url}/${id}`, datos);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
