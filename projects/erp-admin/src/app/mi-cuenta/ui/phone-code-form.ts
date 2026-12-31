import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Rejection } from '@techstore/auth';
import texts from '@techstore/i18n';
import { ActionButton, Banner, Button, CodeField } from '@techstore/ui';
import { CodePurpose } from '../models';
import { codeErrorOf, isCode, problemOf } from './rules';

/** El código del celular conectado, antes de cambiarlo por otro o de apagar el código (CU-08-E38 y E40). */
@Component({
  selector: 'erp-phone-code-form',
  imports: [ActionButton, Banner, Button, CodeField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './phone-code-form.html',
  styleUrl: './phone-code-form.scss',
})
export class PhoneCodeForm {
  private readonly field = viewChild.required(CodeField);

  readonly purpose = input.required<CodePurpose>();
  readonly rejection = input<Rejection | null>(null);
  readonly busy = input(false);
  readonly submitted = output<string>();
  readonly cancelled = output();

  protected readonly texts = computed(() => texts.account[this.purpose()]);
  protected readonly form = texts.account.codeForm;
  protected readonly code = signal('');
  protected readonly left = signal(false);
  protected readonly complete = computed(() => isCode(this.code()));

  /** Lo que dijo el servidor deja de valer al escribir otro código. */
  private readonly rejectedCode = linkedSignal({
    source: this.rejection,
    computation: (rejection) => (codeErrorOf(rejection) ? untracked(this.code) : null),
  });
  protected readonly error = computed(() => {
    if (this.code() === this.rejectedCode()) {
      return codeErrorOf(this.rejection());
    }
    return this.left() && !this.complete() ? texts.account.errors.code : null;
  });
  protected readonly problem = computed(() =>
    codeErrorOf(this.rejection()) ? null : problemOf(this.rejection()),
  );

  focus(): void {
    this.field().focus();
  }

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.complete()) {
      this.submitted.emit(this.code());
    } else {
      this.left.set(true);
      this.focus();
    }
  }
}
