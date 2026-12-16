import { Component, effect, ElementRef, inject, untracked, viewChild } from '@angular/core';
import { Access, Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Button, ErrorState, Loading } from '@techstore/ui';
import { InicioStore } from '../data/inicio.store';
import { BranchList } from '../ui/branch-list';

@Component({
  selector: 'erp-inicio-page',
  imports: [BranchList, Button, ErrorState, Loading],
  providers: [InicioStore],
  templateUrl: './inicio.page.html',
  styleUrl: './inicio.page.scss',
})
export class InicioPage {
  private readonly title = viewChild.required<ElementRef<HTMLElement>>('title');

  protected readonly store = inject(InicioStore);
  protected readonly session = inject(Session);
  protected readonly texts = texts;

  constructor() {
    const { authorization } = inject(Access);
    // También si cambian sus accesos: una sucursal que ya no es suya sale de la lista (FR-004)
    effect(() => {
      authorization();
      untracked(() => this.store.load());
    });
  }

  protected retry(): void {
    this.store.load();
    // El botón pulsado desaparece: sin esto el teclado volvería al principio de la página
    this.title().nativeElement.focus();
  }
}
