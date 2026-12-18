import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Departamento, DepartamentoDatos } from '../modelos';

/** CRUD de departamentos contra la API (/api/departamentos). */
@Injectable({ providedIn: 'root' })
export class DepartamentoService {
  private readonly http = inject(HttpClient);
  private readonly url = '/api/departamentos';

  listar(buscar = '') {
    const params = buscar.trim() ? new HttpParams().set('buscar', buscar.trim()) : undefined;
    return this.http.get<Departamento[]>(this.url, { params });
  }

  obtener(id: number) {
    return this.http.get<Departamento>(`${this.url}/${id}`);
  }

  crear(datos: DepartamentoDatos) {
    return this.http.post<Departamento>(this.url, datos);
  }

  actualizar(id: number, datos: DepartamentoDatos) {
    return this.http.put<Departamento>(`${this.url}/${id}`, datos);
  }

  eliminar(id: number) {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
