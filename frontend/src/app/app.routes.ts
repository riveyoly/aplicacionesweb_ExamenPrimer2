import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'inicio' },
  {
    path: 'inicio',
    title: 'Inicio | Gestión de Empleados',
    loadComponent: () => import('./paginas/inicio/inicio').then((m) => m.Inicio),
  },
  {
    path: 'departamentos',
    title: 'Departamentos | Gestión de Empleados',
    loadComponent: () =>
      import('./paginas/departamentos/departamentos-lista').then((m) => m.DepartamentosLista),
  },
  {
    path: 'departamentos/nuevo',
    title: 'Nuevo departamento | Gestión de Empleados',
    loadComponent: () =>
      import('./paginas/departamentos/departamento-formulario').then((m) => m.DepartamentoFormulario),
  },
  {
    path: 'departamentos/:id/editar',
    title: 'Editar departamento | Gestión de Empleados',
    loadComponent: () =>
      import('./paginas/departamentos/departamento-formulario').then((m) => m.DepartamentoFormulario),
  },
  {
    path: 'empleados',
    title: 'Empleados | Gestión de Empleados',
    loadComponent: () => import('./paginas/empleados/empleados-lista').then((m) => m.EmpleadosLista),
  },
  {
    path: 'empleados/nuevo',
    title: 'Nuevo empleado | Gestión de Empleados',
    loadComponent: () =>
      import('./paginas/empleados/empleado-formulario').then((m) => m.EmpleadoFormulario),
  },
  {
    path: 'empleados/:id/editar',
    title: 'Editar empleado | Gestión de Empleados',
    loadComponent: () =>
      import('./paginas/empleados/empleado-formulario').then((m) => m.EmpleadoFormulario),
  },
  {
    path: 'asignaciones',
    title: 'Asignaciones | Gestión de Empleados',
    loadComponent: () => import('./paginas/asignaciones/asignaciones').then((m) => m.Asignaciones),
  },
  {
    path: '**',
    title: 'Página no encontrada | Gestión de Empleados',
    loadComponent: () => import('./paginas/no-encontrado').then((m) => m.NoEncontrado),
  },
];
