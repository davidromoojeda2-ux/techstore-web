import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import texts from '@techstore/i18n';
import { ActionButton, Button, FieldControl, FormField } from '@techstore/ui';
import { UserData, UserDetail } from '../models';
import { ReasonChoices } from './reason-choices';
import { messageFor, RULES } from './rules';

/** Corregir el nombre o el correo, con su motivo; el usuario no cambia (FR-016). */
@Component({
  selector: 'erp-user-data-form',
  imports: [ReactiveFormsModule, FormField, FieldControl, ReasonChoices, ActionButton, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-data-form.html',
  styleUrl: './forms.scss',
})
export class UserDataForm implements OnInit {
  readonly user = input.required<UserDetail>();
  readonly serverErrors = input<Readonly<Record<string, string>>>({});
  readonly problem = input<string | null>(null);
  readonly busy = input(false);
  readonly submitted = output<UserData>();
  readonly cancelled = output();

  protected readonly texts = texts.users;
  protected readonly form = new FormGroup({
    displayName: new FormControl('', { nonNullable: true, validators: RULES.displayName }),
    email: new FormControl('', { nonNullable: true, validators: RULES.email }),
    reason: new FormControl('', { nonNullable: true, validators: RULES.reason }),
  });
  protected readonly tried = signal(false);
  protected readonly reasonPicked = signal(false);
  private readonly touched = signal<ReadonlySet<string>>(new Set());
  private readonly version = signal(0);

  /** Guardar lo mismo que ya tenía no sirve de nada: se pide un cambio. */
  private readonly unchanged = computed(() => {
    this.version();
    const { displayName, email } = this.form.getRawValue();
    const user = this.user();
    return displayName.trim() === user.displayName && email.trim() === (user.email ?? '');
  });

  protected readonly messages = computed(() => {
    this.version();
    const server = this.serverErrors();
    const shown = (name: string) => this.tried() || this.touched().has(name);
    const { displayName, email, reason } = this.form.controls;
    const errors = this.texts.errors;
    const reasonMissing = this.tried() && !this.reasonPicked() ? errors.reasonPick : null;
    return {
      displayName: messageFor('displayName', displayName, server, shown('displayName')),
      email: messageFor('email', email, server, shown('email')),
      reason: reasonMissing ?? messageFor('reason', reason, server, this.tried()),
      unchanged: this.tried() && this.unchanged() ? errors.unchanged : null,
    };
  });

  ngOnInit(): void {
    const { displayName, email } = this.user();
    this.form.patchValue({ displayName, email: email ?? '' });
    this.form.valueChanges.subscribe(() => {
      this.version.update((n) => n + 1);
    });
  }

  protected leave(name: string): void {
    this.touched.update((names) => new Set([...names, name]));
  }

  protected setReason(reason: string): void {
    this.reasonPicked.set(true);
    this.form.controls.reason.setValue(reason);
  }

  protected submit(): void {
    this.tried.set(true);
    if (this.form.invalid || this.unchanged()) {
      return;
    }
    const value = this.form.getRawValue();
    this.submitted.emit({
      displayName: value.displayName.trim(),
      email: value.email.trim() || null,
      reason: value.reason.trim(),
    });
  }
}
