import { afterNextRender, DOCUMENT, inject, Signal } from '@angular/core';
import { Router } from '@angular/router';
import { PageHeader } from '@techstore/ui';

/**
 * Al pasar de la lista a un perfil, o al volver, desaparece lo que tenía el foco: el teclado sigue
 * desde el título. Si se llega con el menú, el foco se queda en él.
 */
export function focusOnArrival(header: Signal<PageHeader>): void {
  const document = inject(DOCUMENT);
  if (inject(Router).currentNavigation()?.previousNavigation) {
    afterNextRender(() => {
      if (document.activeElement === document.body) {
        header().focus();
      }
    });
  }
}
