import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import texts from '@techstore/i18n';
import { Loading } from '@techstore/ui';

@Component({
  imports: [Loading, RouterOutlet],
  selector: 'erp-root',
  template: `
    @if (!opened()) {
      <ts-loading [label]="texts.access.checking" />
    }
    <router-outlet />
  `,
})
export class App {
  protected readonly texts = texts;
  /** La primera dirección puede esperar a los accesos: hasta entonces no hay ninguna página. */
  protected readonly opened = inject(Router).lastSuccessfulNavigation;
}
