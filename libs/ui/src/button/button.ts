import { Component, ElementRef, inject, input } from '@angular/core';

/** Botón en forma de píldora. Solo uno principal por pantalla (docs/04). */
@Component({
  selector: 'button[ts-button], a[ts-button]',
  template: '<ng-content />',
  styleUrl: './button.scss',
  host: {
    '[attr.type]': 'isLink ? null : type()',
    '[class.secondary]': "variant() === 'secondary'",
  },
})
export class Button {
  readonly variant = input<'primary' | 'secondary'>('primary');
  readonly type = input<'button' | 'submit' | 'reset'>('button');

  protected readonly isLink =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'A';
}
