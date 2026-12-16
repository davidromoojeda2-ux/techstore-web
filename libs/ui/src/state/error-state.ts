import { booleanAttribute, Component, input, output } from '@angular/core';
import { Button } from '../button/button';
import { IconName } from '../icon/icon';
import { StateMessage } from './state-message';

/** Algo falló: qué pasó, cómo seguir y el código que la persona da al equipo (H1-E25). */
@Component({
  selector: 'ts-error-state',
  imports: [Button, StateMessage],
  templateUrl: './error-state.html',
  styleUrls: ['./error-state.scss', './page-state.scss'],
  host: { '[class.page]': 'page()' },
})
export class ErrorState {
  readonly icon = input<IconName>('offline');
  readonly heading = input.required<string>();
  readonly message = input.required<string>();
  readonly retryLabel = input.required<string>();
  readonly codeLabel = input.required<string>();
  /** `traceId` de la respuesta; sin conexión no hay. */
  readonly code = input<string>();
  /** Es todo el contenido de la página, no una parte. */
  readonly page = input(false, { transform: booleanAttribute });
  readonly retry = output();
}
