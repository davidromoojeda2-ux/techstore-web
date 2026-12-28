import { Component } from '@angular/core';

/**
 * Ícono de la marca Tech Solutions: el celular con su canto a la vista (docs/04, «Marca»).
 * Es decorativo: el nombre lo pone quien lo usa. Va sobre blanco: el hueco entre el frente y el canto
 * es de ese color.
 */
@Component({
  selector: 'ts-brand-mark',
  template: `<svg viewBox="0 0 200 200" aria-hidden="true">
    <g transform="translate(-7 -4)">
      <rect class="canto" x="70" y="20" width="88" height="176" rx="22" />
      <rect class="frente" x="56" y="12" width="88" height="176" rx="22" />
      <rect class="pantalla" x="65" y="21" width="70" height="158" rx="13" />
      <rect class="detalle" x="90" y="29" width="20" height="7" rx="3.5" />
      <rect class="detalle" x="84" y="166" width="32" height="6" rx="3" />
    </g>
  </svg>`,
  styleUrl: './brand-mark.scss',
})
export class BrandMark {}
