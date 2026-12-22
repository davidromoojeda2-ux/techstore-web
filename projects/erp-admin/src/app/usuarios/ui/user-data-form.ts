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
import { fill, messageFor, RULES } from './rules';

/** Corregir el nombre o el correo, con su motivo; el usuario no cambia (FR-016). */
@Component({
  selector: 'erp-user-data-form',
  imports: [ReactiveFormsModule, FormField, FieldControl, ActionButton, Button],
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
  private readonly touched = signal<ReadonlySet<string>>(new Set());
  private readonly version = signal(0);

  protected readonly keepsUsername = computed(() =>
    fill(this.texts.dataDialog.keepsUsername, { username: this.user().username ?? '' }),
  );

  protected readonly messages = computed(() => {
    this.version();
    const server = this.serverErrors();
    const shown = (name: string) => this.tried() || this.touched().has(name);
    const { displayName, email, reason } = this.form.controls;
    return {
      displayName: messageFor('displayName', displayName, server, shown('displayName')),
      email: messageFor('email', email, server, shown('email')),
      reason: messageFor('reason', reason, server, shown('reason')),
    };
  });

  ngOnInit(): void {
    const { displayName, email } = this.user();
    this.form.patchValue({ displayName, email: email ?? '' });
    this.form.valueChanges.subscribe(() => this.version.update((n) => n + 1));
  }

  protected leave(name: string): void {
    this.touched.update((names) => new Set([...names, name]));
  }

  protected submit(): void {
    this.tried.set(true);
    if (this.form.invalid) {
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
