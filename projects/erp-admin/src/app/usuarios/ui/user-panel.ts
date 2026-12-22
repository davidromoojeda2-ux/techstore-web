import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { Badge, Button, ErrorState, Loading, SidePanel } from '@techstore/ui';
import { DetailState } from '../models';
import { statusOf } from './rules';
import { UserCard } from './user-card';

/** La ficha de quien se eligió, con las acciones que el servidor le permite (FR-019). */
@Component({
  selector: 'erp-user-panel',
  imports: [SidePanel, Badge, Button, Loading, ErrorState, UserCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-panel.html',
  styleUrl: './user-panel.scss',
})
export class UserPanel {
  readonly state = input.required<DetailState>();
  readonly editData = output();
  readonly assign = output();
  readonly retry = output();

  protected readonly texts = texts.users;
  protected readonly failures = texts.failures;

  protected readonly status = computed(() => {
    const state = this.state();
    return state.status === 'ready' ? statusOf(state.user.status) : null;
  });

  protected readonly canAssign = computed(() => {
    const state = this.state();
    return state.status === 'ready' && state.user.allowedActions.includes('ASSIGN');
  });
}
