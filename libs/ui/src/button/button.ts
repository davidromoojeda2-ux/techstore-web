import { Component, ElementRef, inject, input } from '@angular/core';

/** Botón en forma de píldora. Solo uno principal por pantalla (docs/04). */
@Component({
  selector: 'button[ts-button], a[ts-button]',
  template: '<ng-content />',
  styleUrl: './button.scss',
  host: {
    '[attr.type]': 'isLink ? null : type()',
    '[class.secondary]': "variant() === 'secondary'",
    '[class.large]': "size() === 'large'",
  },
})
export class Button {
  readonly variant = input<'primary' | 'secondary'>('primary');
  /** Grande solo en las páginas de una sola acción, como el ingreso. */
  readonly size = input<'normal' | 'large'>('normal');
  readonly type = input<'button' | 'submit' | 'reset'>('button');

  protected readonly isLink =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';
}
