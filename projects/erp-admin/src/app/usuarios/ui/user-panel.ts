import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';
import { Badge, Banner, Button, ErrorState, Loading, SidePanel, Switch } from '@techstore/ui';
import { DetailState, UserAction } from '../models';
import { statusOf } from './rules';
import { UserCard } from './user-card';
import { UserLock } from './user-lock';
import { UserSessions } from './user-sessions';

/** Lo que se hace desde la ficha sin abrir una ventana. */
export type PanelAction = 'unlock' | 'sessions';

/** La ficha de quien se eligió, con las acciones que el servidor le permite (FR-019). */
@Component({
  selector: 'erp-user-panel',
  imports: [
    SidePanel,
    Badge,
    Banner,
    Button,
    Loading,
    ErrorState,
    Switch,
    UserCard,
    UserLock,
    UserSessions,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-panel.html',
  styleUrl: './user-panel.scss',
})
export class UserPanel {
  private readonly side = viewChild(SidePanel);

  readonly state = input.required<DetailState>();
  /** La que espera al servidor, si es de esta persona. */
  readonly acting = input<PanelAction | null>(null);
  /** Hay una en espera, de quien sea: hasta que responda, lo demás queda apagado. */
  readonly waiting = input(false);
  /** Por qué no se pudo hacer, ya en palabras. */
  readonly problem = input<string | null>(null);
  readonly editData = output();
  readonly assign = output();
  readonly unlock = output();
  readonly closeSessions = output();
  readonly givePassword = output();
  readonly changePhone = output();
  /** Pidió activar la cuenta o darla de baja: el interruptor espera a que se confirme. */
  readonly activate = output<boolean>();
  readonly retry = output();

  protected readonly texts = texts.users;
  protected readonly failures = texts.failures;

  protected readonly status = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? statusOf(state.user.status) : null;
  });

  /** Al pie de la ficha, solo las que puede hacer con esta persona. */
  protected readonly buttons = computed(() => {
    const { assign, givePassword, changedPhone } = this.texts.panel;
    return [
      { action: 'ASSIGN', label: assign, press: () => this.assign.emit() },
      { action: 'GIVE_PASSWORD', label: givePassword, press: () => this.givePassword.emit() },
      { action: 'REMOVE_PHONE', label: changedPhone, press: () => this.changePhone.emit() },
    ].filter((button) => this.can(button.action as UserAction));
  });

  /** Para seguir en la ficha si desaparece el botón que tenía el teclado. */
  focus(): void {
    this.side()?.focus();
  }

  protected can(action: UserAction): boolean {
    const state = this.state();
    return state.status === 'ready' && state.user.allowedActions.includes(action);
  }
}
