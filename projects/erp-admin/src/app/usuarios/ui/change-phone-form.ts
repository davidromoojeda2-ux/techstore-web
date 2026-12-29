import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';
import { Banner, fill, ReasonForm, Switch } from '@techstore/ui';

/** Quitar el celular anterior: primero comprobar que es la persona, después el motivo (FR-026). */
@Component({
  selector: 'erp-change-phone-form',
  imports: [Banner, ReasonForm, Switch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './change-phone-form.html',
})
export class ChangePhoneForm {
  private readonly confirmation = viewChild.required(Switch);

  readonly name = input.required<string>();
  readonly rejected = input(false);
  readonly problem = input<string | null>(null);
  readonly busy = input(false);
  readonly submitted = output<string>();
  readonly cancelled = output();

  protected readonly texts = texts.users.phoneDialog;
  protected readonly form = texts.users.form;
  protected readonly errors = texts.users.errors;
  protected readonly checked = signal(false);
  protected readonly tried = signal(false);
  protected readonly check = computed(() => fill(this.texts.check, { name: this.name() }));
  protected readonly checkedLabel = computed(() => fill(this.texts.checked, { name: this.name() }));

  protected onTried(): void {
    this.tried.set(true);
    if (!this.checked()) {
      this.confirmation().focus();
    }
  }
}
