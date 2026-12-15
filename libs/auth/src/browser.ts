import { DOCUMENT, inject, Injectable } from '@angular/core';

/** Salidas de la aplicación. El ingreso y el cierre son páginas del servidor, no rutas de Angular. */
@Injectable({ providedIn: 'root' })
export class Browser {
  private readonly location = inject(DOCUMENT).location;

  go(url: string): void {
    this.location.assign(url);
  }

  /** Como `go`, pero «Atrás» no regresa a la página actual. */
  replace(url: string): void {
    this.location.replace(url);
  }

  reload(): void {
    this.location.reload();
  }
}
