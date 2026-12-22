import { Component, input, model } from '@angular/core';
import { Icon } from '../icon/icon';

/** Búsqueda de la lista y, al lado, los filtros que pone quien la usa. */
@Component({
  selector: 'ts-filter-bar',
  imports: [Icon],
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.scss',
})
export class FilterBar {
  readonly label = input.required<string>();
  readonly placeholder = input<string>('');
  readonly maxLength = input(80);
  readonly query = model('');

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }
}
