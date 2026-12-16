import { booleanAttribute, Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

/** Dibujo, título, explicación y acción. Pieza interna de los estados vacío y de error. */
@Component({
  selector: 'ts-state-message',
  imports: [Icon],
  templateUrl: './state-message.html',
  styleUrl: './state-message.scss',
  host: { '[class.failure]': 'failure()', '[class.page]': 'page()' },
})
export class StateMessage {
  readonly icon = input.required<IconName>();
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly failure = input(false);
  /** Es todo el contenido de la página: ocupa su espacio y su título es el principal. */
  readonly page = input(false, { transform: booleanAttribute });
}
