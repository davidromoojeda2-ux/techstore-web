import { Component, computed, input } from '@angular/core';
import { encode } from 'uqr';

/**
 * Un texto como cuadro QR, para leerlo con la cámara. Se arma en el navegador: el texto no sale a
 * ningún servicio. Es un apoyo: quien lo usa muestra también el dato escrito.
 */
@Component({
  selector: 'ts-qr-code',
  template: `<svg [attr.viewBox]="box()" role="img" [attr.aria-label]="label()">
    <path [attr.d]="path()" />
  </svg>`,
  styleUrl: './qr-code.scss',
})
export class QrCode {
  readonly value = input.required<string>();
  /** Qué es, para quien no ve el cuadro. */
  readonly label = input.required<string>();

  // «M» se lee aunque se pierda el 15 %, como con un reflejo en la pantalla
  private readonly drawing = computed(() => encode(this.value(), { ecc: 'M', border: 0 }));
  protected readonly box = computed(() => `0 0 ${this.drawing().size} ${this.drawing().size}`);
  protected readonly path = computed(() =>
    this.drawing()
      .data.map((cells, y) => cells.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')).join(''))
      .join(''),
  );
}
