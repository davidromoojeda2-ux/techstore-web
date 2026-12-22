import { Component, input } from '@angular/core';

export type BadgeTone = 'normal' | 'attention' | 'failure' | 'off' | 'info';

/** Estado en una píldora: lo urgente en amarillo, lo fallido en rojo (docs/04). */
@Component({
  selector: 'ts-badge',
  template: '<ng-content />',
  styleUrl: './badge.scss',
  host: { '[class]': 'tone()' },
})
export class Badge {
  readonly tone = input<BadgeTone>('normal');
}
