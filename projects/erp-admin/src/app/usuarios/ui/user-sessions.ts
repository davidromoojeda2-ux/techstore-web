import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { ActionButton, fill } from '@techstore/ui';
import { OpenSession } from '../models';
import { whenOf } from './rules';

/** Dónde tiene abierta su cuenta, en la web y en la app, y «Cerrar todas» (CU-19-E41). */
@Component({
  selector: 'erp-user-sessions',
  imports: [ActionButton],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h3>{{ heading() }}</h3>
    @if (sessions().length > 0) {
      <ul>
        @for (session of sessions(); track $index) {
          <li>{{ describe(session) }}</li>
        }
      </ul>
      @if (canClose()) {
        <button
          ts-action-button
          variant="secondary"
          [busy]="busy()"
          [disabled]="waiting()"
          [busyLabel]="texts.closingSessions"
          (click)="closeAll.emit()"
        >
          {{ texts.closeSessions }}
        </button>
      }
    }
  `,
  styleUrl: './user-sessions.scss',
})
export class UserSessions {
  readonly sessions = input.required<readonly OpenSession[]>();
  readonly canClose = input(false);
  readonly busy = input(false);
  /** Otra acción de la ficha espera al servidor. */
  readonly waiting = input(false);
  readonly closeAll = output();

  protected readonly texts = texts.users.panel;
  protected readonly heading = computed(() => {
    const count = this.sessions().length;
    if (count === 0) {
      return this.texts.noSessions;
    }
    return count === 1 ? this.texts.oneSession : fill(this.texts.manySessions, { count });
  });

  protected describe({ client, startedAt }: OpenSession): string {
    return fill(this.texts.session, { client, date: whenOf(startedAt) });
  }
}
