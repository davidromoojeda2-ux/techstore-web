import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { Session } from '@techstore/auth';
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
  /** Mientras la sesión se cierra, o si no se pudo cerrar, la pantalla no muestra datos. */
  protected readonly leaving = computed(
    () => this.session.closing() || this.session.closeFailure() !== undefined,
  );

  constructor() {
    this.store.load();
  }

  protected retry(): void {
    this.store.load();
    this.focusTitle();
  }

  protected close(): void {
    this.session.close();
    this.focusTitle();
  }

  protected keepOpen(): void {
    this.session.keepOpen();
    this.focusTitle();
  }

  /** El botón pulsado desaparece: sin esto el teclado volvería al principio de la página. */
  private focusTitle(): void {
    this.title().nativeElement.focus();
  }
}
