import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';
import { ActionButton, Badge, Banner, ErrorState, fill, Loading, SidePanel } from '@techstore/ui';
import { Decision, DetailState, DeviceDetail } from '../models';
import { DeviceWords } from './device-words';
import { isOut, signatureOf, statusOf, whenOf } from './rules';

/** La ficha del equipo elegido: qué es, quién lo registró y, si espera, aprobarlo o rechazarlo. */
@Component({
  selector: 'erp-device-panel',
  imports: [SidePanel, Badge, Banner, ActionButton, Loading, ErrorState, DeviceWords],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './device-panel.html',
  styleUrl: './device-panel.scss',
})
export class DevicePanel {
  private readonly side = viewChild(SidePanel);

  readonly state = input.required<DetailState>();
  /** La decisión sobre este equipo que espera al servidor. */
  readonly deciding = input<Decision | null>(null);
  /** Una decisión, de este equipo o de otro, espera al servidor. */
  readonly waiting = input(false);
  /** Por qué no se pudo decidir, ya en palabras. */
  readonly problem = input<string | null>(null);
  readonly decide = output<Decision>();
  readonly retry = output();

  protected readonly texts = texts.devices.panel;
  protected readonly failures = texts.failures;
  protected readonly statusOf = statusOf;
  protected readonly isOut = isOut;

  protected readonly canDecide = computed(() => {
    const state = this.state();
    return state.status === 'ready' && state.device.allowedActions.includes('APPROVE');
  });

  /** Para seguir en la ficha cuando desaparecen los botones que tenían el teclado. */
  focus(): void {
    this.side()?.focus();
  }

  protected subtitleOf({ model, branch }: DeviceDetail): string {
    return fill(this.texts.subtitle, { model, branch: branch.name });
  }

  protected factsOf(device: DeviceDetail): readonly { name: string; value: string }[] {
    const { owner, decided, status, registeredAt, lastSeenAt, codeCreated } = device;
    const rejected = status === 'REJECTED';
    const facts = [
      { name: this.texts.owner, value: owner?.name },
      {
        name: rejected ? this.texts.rejectedBy : this.texts.approvedBy,
        value: decided && signatureOf(decided),
      },
      rejected
        ? { name: this.texts.registeredAt, value: whenOf(registeredAt) }
        : { name: this.texts.lastSeen, value: whenOf(lastSeenAt) },
      { name: this.texts.codeBy, value: signatureOf(codeCreated) },
    ];
    return facts.flatMap(({ name, value }) => (value ? [{ name, value }] : []));
  }
}
