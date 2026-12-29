import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { ActionButton, fill, TimeRuler, timeOf } from '@techstore/ui';
import { Lock } from '../models';

const MINUTE = 60_000;

/** Desde qué hora no puede entrar y hasta cuál, y «Desbloquear ahora» para quien puede (FR-023). */
@Component({
  selector: 'erp-user-lock',
  imports: [ActionButton, TimeRuler],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p>{{ message() }}</p>
    <ts-time-ruler
      [total]="total()"
      [elapsed]="elapsed()"
      [startLabel]="since()"
      [endLabel]="until()"
    />
    @if (canUnlock()) {
      <button
        ts-action-button
        [busy]="busy()"
        [disabled]="waiting()"
        [busyLabel]="texts.unlocking"
        (click)="unlock.emit()"
      >
        {{ texts.unlock }}
      </button>
    }
  `,
  styleUrl: './user-lock.scss',
})
export class UserLock {
  readonly lock = input.required<Lock>();
  readonly canUnlock = input(false);
  readonly busy = input(false);
  /** Otra acción de la ficha espera al servidor. */
  readonly waiting = input(false);
  readonly unlock = output();

  protected readonly texts = texts.users.panel;
  protected readonly until = computed(() => timeOf(this.lock().until));
  protected readonly since = computed(() =>
    fill(this.texts.lockedSince, { time: timeOf(this.lock().since) }),
  );
  protected readonly message = computed(() => fill(this.texts.locked, { time: this.until() }));

  private readonly start = computed(() => Date.parse(this.lock().since));
  /** Casi siempre 15; menos si falló dos veces en un segundo, que es otra regla del ingreso. */
  protected readonly total = computed(() =>
    Math.max(1, Math.round((Date.parse(this.lock().until) - this.start()) / MINUTE)),
  );
  protected readonly elapsed = computed(() =>
    Math.max(0, Math.floor((Date.now() - this.start()) / MINUTE)),
  );
}
