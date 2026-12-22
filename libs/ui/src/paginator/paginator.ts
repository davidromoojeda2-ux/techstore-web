import { Component, computed, input, output } from '@angular/core';
import { Button } from '../button/button';

/** Cuántos hay y, si no caben, el paso a la página anterior o la siguiente. */
@Component({
  selector: 'ts-paginator',
  imports: [Button],
  templateUrl: './paginator.html',
  styleUrl: './paginator.scss',
})
export class Paginator {
  /** Desde 0, como en la API. */
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly total = input.required<number>();
  /** Por ejemplo «14 usuarios». */
  readonly summary = input.required<string>();
  /** Por ejemplo «Página 1 de 2». */
  readonly position = input.required<string>();
  readonly previousLabel = input.required<string>();
  readonly nextLabel = input.required<string>();
  readonly pageChange = output<number>();

  protected readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.size())));
}
