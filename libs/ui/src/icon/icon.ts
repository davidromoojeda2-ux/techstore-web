import { Component, computed, input } from '@angular/core';

/** Dibujos de una línea, de prototipos-v2/compartido/base.js, en un lienzo de 48 × 48. */
const ICONS = {
  back: 'M41 24H8M20 12L8 24L20 36',
  campaigns: 'M7 19V29H14L34 39V9L14 19ZM14 29L17 41H23L21 32M40 19V29',
  devices:
    'M22 38H9A4 4 0 0 1 5 34V12A4 4 0 0 1 9 8H35A4 4 0 0 1 39 12V13M31.5 19H39.5A3.5 3.5 0 0 1 43 22.5V38.5A3.5 3.5 0 0 1 39.5 42H31.5A3.5 3.5 0 0 1 28 38.5V22.5A3.5 3.5 0 0 1 31.5 19Z',
  done: 'M11 25L20 34L38 15',
  home: 'M7 22L24 7L41 22M12 18V41H36V18M20 41V29H28V41',
  key: 'M25 32A9 9 0 1 1 7 32A9 9 0 1 1 25 32M22.5 25.5L41 7M33 15L39 21M27 21L31 25',
  lock: 'M14 21H34A4 4 0 0 1 38 25V38A4 4 0 0 1 34 42H14A4 4 0 0 1 10 38V25A4 4 0 0 1 14 21ZM16 21V14A8 8 0 0 1 32 14V21',
  offline: 'M5 19C16 9 32 9 43 19M12 27C19 21 29 21 36 27M24 36V36.1M8 8L40 42',
  person: 'M32 15A8 8 0 1 1 16 15A8 8 0 1 1 32 15M9 41C9 31 16 28 24 28S39 31 39 41',
  reports: 'M8 41V27M19 41V17M30 41V23M41 41V8',
  search: 'M34 21A13 13 0 1 1 8 21A13 13 0 1 1 34 21M31 31L41 41',
  store: 'M9 22V41H39V22M6 20L10 8H38L42 20ZM19 41V29H29V41',
};

export type IconName = keyof typeof ICONS;

/** Dibujo decorativo: el nombre lo pone siempre quien lo usa. */
@Component({
  selector: 'ts-icon',
  template: '<svg viewBox="0 0 48 48" aria-hidden="true"><path [attr.d]="path()" /></svg>',
  styleUrl: './icon.scss',
})
export class Icon {
  readonly name = input.required<IconName>();
  protected readonly path = computed(() => ICONS[this.name()]);
}
