import { booleanAttribute, Component, input } from '@angular/core';

/**
 * El botón de una acción que va al servidor: mientras espera la respuesta dice qué hace y no se
 * puede pulsar otra vez. Quién lo ve lo decide `*hasPermission`.
 */
@Component({
  selector: 'button[ts-action-button]',
  template: `<span [hidden]="busy()"><ng-content /></span>
    @if (busy()) {
      <span>{{ busyLabel() }}</span>
    }`,
  styleUrls: ['../button/button.scss', './action-button.scss', './incomplete.scss'],
  host: {
    '[attr.type]': 'type()',
    '[disabled]': 'busy() || disabled()',
    '[attr.aria-disabled]': 'incomplete() || null',
    '[attr.aria-busy]': 'busy() || null',
    '[class.secondary]': "variant() === 'secondary'",
    '[class.pay]': "variant() === 'pay'",
    '[class.danger]': "variant() === 'danger'",
  },
})
export class ActionButton {
  /** `pay` (verde) solo para lo que cobra, paga o entrega dinero (docs/04). */
  readonly variant = input<'primary' | 'secondary' | 'pay' | 'danger'>('primary');
  readonly type = input<'button' | 'submit'>('button');
  readonly busy = input(false, { transform: booleanAttribute });
  readonly busyLabel = input.required<string>();
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Falta completar algo: se ve apagado, y al tocarlo quien lo usa marca qué falta (docs/04, regla 8). */
  readonly incomplete = input(false, { transform: booleanAttribute });
}
