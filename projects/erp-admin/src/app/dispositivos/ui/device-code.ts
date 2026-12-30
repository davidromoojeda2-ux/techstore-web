import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';
import {
  ActionButton,
  Banner,
  Button,
  fill,
  QrCode,
  SecretBox,
  TimeRuler,
  timeOf,
} from '@techstore/ui';
import { DeviceCode } from '../models';

const MINUTE = 60_000;
const TOTAL = 15;
/** Lo que la app espera leer con la cámara (research R13). */
const QR_PREFIX = 'TECHSTORE:EQUIPO:';

/** El código de un equipo, para leerlo con la cámara o escribirlo, y cuánto le queda (FR-002). */
@Component({
  selector: 'erp-device-code',
  imports: [ActionButton, Banner, Button, QrCode, SecretBox, TimeRuler],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './device-code.html',
  styleUrl: './device-code.scss',
})
export class DeviceCodeView {
  private readonly news = viewChild.required<ElementRef<HTMLElement>>('news');

  readonly code = input.required<DeviceCode>();
  /** Se está anulando, o se genera otro porque venció. */
  readonly busy = input(false);
  readonly problem = input<string | null>(null);
  readonly cancelCode = output();
  readonly again = output();
  readonly done = output();

  protected readonly texts = texts.devices.code;
  protected readonly busyAgain = texts.devices.form.busy;
  protected readonly total = TOTAL;
  private readonly now = signal(Date.now());

  protected readonly qr = computed(() => QR_PREFIX + this.code().code);
  /** «K7M4 92QX»: en dos grupos se dicta y se copia mejor. */
  protected readonly written = computed(() =>
    [this.code().code.slice(0, 4), this.code().code.slice(4)].join(' '),
  );
  private readonly left = computed(() => Date.parse(this.code().expiresAt) - this.now());
  protected readonly expired = computed(() => this.left() <= 0);
  protected readonly elapsed = computed(() => Math.max(0, TOTAL - Math.ceil(this.left() / MINUTE)));
  protected readonly until = computed(() => this.withTime(this.texts.until));
  protected readonly expiredText = computed(() => this.withTime(this.texts.expired));
  protected readonly totalText = fill(this.texts.total, { minutes: TOTAL });

  constructor() {
    effect((onCleanup) => {
      const clock = setInterval(() => this.now.set(Date.now()), 1_000);
      onCleanup(() => clearInterval(clock));
    });
    // Llega, y vence, con la ventana ya abierta: con el foco en el texto, el lector lo anuncia
    afterRenderEffect(() => {
      this.expired();
      this.focus();
    });
  }

  focus(): void {
    this.news().nativeElement.focus();
  }

  private withTime(template: string): string {
    return fill(template, { time: timeOf(this.code().expiresAt) });
  }
}
