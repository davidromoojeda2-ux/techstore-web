import { booleanAttribute, Component, input } from '@angular/core';
import { IconName } from '../icon/icon';
import { StateMessage } from './state-message';

/** No hay nada que mostrar: dice por qué y deja dentro la acción siguiente. */
@Component({
  selector: 'ts-empty-state',
  imports: [StateMessage],
  styleUrl: './page-state.scss',
  host: { '[class.page]': 'page()' },
  template: `
    <ts-state-message [icon]="icon()" [heading]="heading()" [message]="message()" [page]="page()">
      <ng-content />
    </ts-state-message>
  `,
})
export class EmptyState {
  readonly icon = input.required<IconName>();
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  /** Es todo el contenido de la página, no una parte. */
  readonly page = input(false, { transform: booleanAttribute });
}
