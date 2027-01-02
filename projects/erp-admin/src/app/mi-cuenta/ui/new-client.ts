import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { ActionButton, Banner, Button, fill, momentOf } from '@techstore/ui';
import { NewClientNotice } from '../models';

/**
 * «¿Entraste tú?» (CU-08-E59 y E60). Solo pregunta en un equipo que ya se usaba antes de ese
 * ingreso; en los demás dice dónde responder. Quién puede, lo decide el servidor.
 */
@Component({
  selector: 'erp-new-client',
  imports: [ActionButton, Banner, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ts-banner tone="attention">
      <b>{{ phrase() }}</b>
      <small>{{ detail() }}</small>
      @if (notice().canAnswer) {
        <span bannerAction>
          <button
            ts-action-button
            variant="secondary"
            [busy]="confirming()"
            [busyLabel]="texts.confirming"
            [disabled]="waiting()"
            (click)="confirmed.emit()"
          >
            {{ texts.yes }}
          </button>
          <button
            ts-action-button
            variant="secondary"
            [busyLabel]="texts.no"
            [disabled]="waiting()"
            (click)="rejected.emit()"
          >
            {{ texts.no }}
          </button>
        </span>
      }
    </ts-banner>
  `,
  styleUrl: './new-client.scss',
})
export class NewClient {
  readonly notice = input.required<NewClientNotice>();
  readonly confirming = input(false);
  /** Otra acción de la pantalla espera al servidor. */
  readonly waiting = input(false);
  readonly confirmed = output();
  readonly rejected = output();

  protected readonly texts = texts.account.newClient;
  private readonly when = computed(() => momentOf(this.notice().occurredAt, texts.newClient.when));
  protected readonly phrase = computed(() => {
    const { canAnswer, current, client } = this.notice();
    const template = canAnswer ? this.texts.question : current ? this.texts.here : this.texts.other;
    return fill(template, { client, when: this.when() });
  });
  protected readonly detail = computed(() =>
    this.notice().canAnswer ? fill(this.texts.detail, { when: this.when() }) : this.texts.elsewhere,
  );
}
