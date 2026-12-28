import { Component, computed, input } from '@angular/core';

export type BannerTone = 'info' | 'attention' | 'failure';

/**
 * Una frase que la persona debe ver antes de seguir y, si hace falta, su acción con `bannerAction`.
 * Rojo si algo falló, contorno ámbar si hay que tener cuidado y azul si solo informa (docs/04).
 */
@Component({
  selector: 'ts-banner',
  template: `<p><ng-content /></p>
    <ng-content select="[bannerAction]" />`,
  styleUrl: './banner.scss',
  host: { '[class]': 'tone()', '[attr.role]': 'role()' },
})
export class Banner {
  readonly tone = input<BannerTone>('info');
  protected readonly role = computed(() => (this.tone() === 'failure' ? 'alert' : 'status'));
}
