import { Component, input } from '@angular/core';

export type BadgeTone = 'normal' | 'attention' | 'failure' | 'off' | 'info';

/**
 * Estado en una píldora, siempre con su palabra: rojo si ya pasó o falta, ámbar si está por pasar y
 * gris si es normal (docs/04, «Jerarquía del color»).
 */
@Component({
  selector: 'ts-badge',
  template: '<ng-content />',
  styleUrl: './badge.scss',
  host: { '[class]': 'tone()' },
})
export class Badge {
  readonly tone = input<BadgeTone>('normal');
}
