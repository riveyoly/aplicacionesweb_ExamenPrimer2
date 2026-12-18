import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { DialogoConfirmacion } from './compartido/dialogo-confirmacion';
import { Navbar } from './compartido/navbar';
import { Notificaciones } from './compartido/notificaciones';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Navbar, Notificaciones, DialogoConfirmacion],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly anio = new Date().getFullYear();
}
