import { HttpErrorResponse } from '@angular/common/http';

/** Departamento tal como lo devuelve la API. */
export interface Departamento {
  departamentoId: number;
  nombre: string;
  ubicacion: string;
  jefeDepartamento: string;
  extension: string;
  totalEmpleados: number;
}

export type DepartamentoDatos = Pick<Departamento, 'nombre' | 'ubicacion' | 'jefeDepartamento' | 'extension'>;

/** Empleado con los nombres de los departamentos a los que esta asignado. */
export interface Empleado {
  empleadoId: number;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  departamentos: string[];
}

export type EmpleadoDatos = Pick<Empleado, 'nombre' | 'apellido' | 'email' | 'telefono'>;

/** Asignacion de un empleado a un departamento. fechaAsignacion: "AAAA-MM-DD". */
export interface Asignacion {
  asignacionId: number;
  empleadoId: number;
  empleado: string;
  email: string;
  departamentoId: number;
  departamento: string;
  cargo: string;
  fechaAsignacion: string;
}

export interface AsignacionDatos {
  empleadoId: number | null;
  departamentoId: number | null;
  cargo: string;
  fechaAsignacion: string | null;
}

export interface Resumen {
  totalDepartamentos: number;
  totalEmpleados: number;
  totalAsignaciones: number;
  empleadosSinDepartamento: number;
}

/** Formato ProblemDetails que devuelve la API en todos los errores. */
export interface Problema {
  status?: number;
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
}

export function leerProblema(error: unknown): Problema {
  if (error instanceof HttpErrorResponse && error.error && typeof error.error === 'object') {
    return error.error as Problema;
  }
  return {};
}

/** Busca los errores de un campo sin importar mayusculas (Nombre / nombre / $.nombre). */
export function erroresDeCampo(problema: Problema, campo: string): string[] {
  const clave = Object.keys(problema.errors ?? {}).find(
    (k) => k.toLowerCase().replace('$.', '') === campo.toLowerCase(),
  );
  return clave ? problema.errors![clave] : [];
}
