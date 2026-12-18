import { Component, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar navbar-expand-md navbar-dark barra" aria-label="Navegación principal">
      <div class="container">
        <a class="navbar-brand fw-semibold" routerLink="/inicio">
          <span class="marca-icono" aria-hidden="true">GE</span> Gestión de Empleados
        </a>

        <button
          class="navbar-toggler"
          type="button"
          aria-controls="menu-principal"
          [attr.aria-expanded]="menuAbierto()"
          aria-label="Abrir menú"
          (click)="menuAbierto.set(!menuAbierto())"
        >
          <span class="navbar-toggler-icon"></span>
        </button>

        <div class="collapse navbar-collapse" id="menu-principal" [class.show]="menuAbierto()">
          <ul class="navbar-nav ms-auto">
            @for (enlace of enlaces; track enlace.ruta) {
              <li class="nav-item">
                <a class="nav-link" [routerLink]="enlace.ruta" routerLinkActive="active" ariaCurrentWhenActive="page">
                  {{ enlace.texto }}
                </a>
              </li>
            }
          </ul>
        </div>
      </div>
    </nav>
  `,
  styles: `
    .barra {
      background: var(--gris-oscuro);
      border-bottom: 3px solid var(--naranja);
    }
    .marca-icono {
      display: inline-grid;
      place-items: center;
      width: 2rem;
      height: 2rem;
      margin-right: 0.35rem;
      border-radius: 0.5rem;
      background: var(--naranja);
      color: #fff;
      font-size: 0.85rem;
      font-weight: 700;
    }
    .nav-link.active {
      color: #fff !important;
      box-shadow: inset 0 -2px 0 var(--naranja);
    }
  `,
})
export class Navbar {
  protected readonly menuAbierto = signal(false);
  protected readonly enlaces = [
    { ruta: '/inicio', texto: 'Inicio' },
    { ruta: '/departamentos', texto: 'Departamentos' },
    { ruta: '/empleados', texto: 'Empleados' },
    { ruta: '/asignaciones', texto: 'Asignaciones' },
  ];

  constructor() {
    // En pantallas pequenas el menu se cierra al navegar
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuAbierto.set(false));
  }
}
