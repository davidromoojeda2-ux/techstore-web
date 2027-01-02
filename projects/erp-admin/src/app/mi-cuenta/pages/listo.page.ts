import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Access } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Button, EmptyState, ErrorState, Loading, PageHeader, Toasts } from '@techstore/ui';
import { MiCuentaStore } from '../data/mi-cuenta.store';

/**
 * El regreso de la página de ingreso (CU-08-E35, E38 y E39). Pregunta al servidor qué cambió, lo
 * cuenta y sigue a Mi cuenta. Si el servidor no pudo terminar, no dice que se guardó: ofrece reintentar.
 */
@Component({
  selector: 'erp-listo-page',
  imports: [Button, EmptyState, ErrorState, Loading, PageHeader, RouterLink],
  providers: [MiCuentaStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './listo.page.html',
  styleUrl: './listo.page.scss',
})
export class ListoPage {
  private readonly header = viewChild.required(PageHeader);
  private readonly access = inject(Access);
  private readonly store = inject(MiCuentaStore);
  private readonly router = inject(Router);
  private readonly toasts = inject(Toasts);

  protected readonly texts = texts;
  protected readonly view = signal<'checking' | 'discarded' | 'failed'>('checking');
  protected readonly traceId = signal<string | undefined>(undefined);

  constructor() {
    void this.check();
  }

  protected retry(): void {
    this.header().focus();
    void this.check();
  }

  private async check(): Promise<void> {
    this.view.set('checking');
    const outcome = await this.store.settle();
    if (!outcome.ok) {
      const { code, failure } = outcome.rejection;
      // El ingreso caído no es una falla por reportar: se reintenta y ya
      this.traceId.set(code === 'IDENTITY_PROVIDER_UNAVAILABLE' ? undefined : failure.traceId);
      this.view.set('failed');
      return;
    }
    const last = outcome.value.at(-1);
    if (last === 'PHONE_DISCARDED') {
      this.view.set('discarded');
      return;
    }
    if (last) {
      // Cambiar la contraseña responde «No fui yo»: Mi cuenta no debe preguntarlo otra vez
      await this.access.renew();
      this.toasts.show(texts.account.back.changes[last]);
    }
    await this.router.navigateByUrl('/mi-cuenta', { replaceUrl: true });
  }
}
