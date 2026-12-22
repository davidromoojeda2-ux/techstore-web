import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import texts from '@techstore/i18n';
import { ActionButton, Button, FieldControl, FormField } from '@techstore/ui';
import { NewUser, ProfileOption, Ref } from '../models';
import { BranchPicker } from './branch-picker';
import { messageFor, RULES } from './rules';

/** Los datos de una cuenta nueva con su primer perfil (FR-015). */
@Component({
  selector: 'erp-create-user-form',
  imports: [ReactiveFormsModule, FormField, FieldControl, BranchPicker, ActionButton, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './create-user-form.html',
  styleUrl: './forms.scss',
})
export class CreateUserForm {
  readonly profiles = input.required<readonly ProfileOption[]>();
  readonly branches = input.required<readonly Ref[]>();
  /** Código de cada campo que el servidor rechazó. */
  readonly serverErrors = input<Readonly<Record<string, string>>>({});
  /** Lo que no es de un campo, ya en palabras. */
  readonly problem = input<string | null>(null);
  readonly busy = input(false);
  readonly submitted = output<NewUser>();
  readonly cancelled = output();

  protected readonly texts = texts.users;
  protected readonly form = new FormGroup({
    displayName: new FormControl('', { nonNullable: true, validators: RULES.displayName }),
    username: new FormControl('', { nonNullable: true, validators: RULES.username }),
    email: new FormControl('', { nonNullable: true, validators: RULES.email }),
    profileId: new FormControl('', { nonNullable: true, validators: [] }),
  });
  protected readonly allBranches = signal(false);
  protected readonly branchIds = signal<readonly string[]>([]);
  protected readonly tried = signal(false);
  private readonly touched = signal<ReadonlySet<string>>(new Set());
  /** Vuelve a calcular los mensajes cuando cambia un valor. */
  private readonly version = signal(0);

  constructor() {
    this.form.valueChanges.subscribe(() => this.version.update((n) => n + 1));
  }

  protected readonly messages = computed(() => {
    this.version();
    const server = this.serverErrors();
    const shown = (name: string) => this.tried() || this.touched().has(name);
    const controls = this.form.controls;
    const profileMissing = !controls.profileId.value;
    const branchesMissing = !this.allBranches() && this.branchIds().length === 0;
    return {
      displayName: messageFor('displayName', controls.displayName, server, shown('displayName')),
      username: messageFor('username', controls.username, server, shown('username')),
      email: messageFor('email', controls.email, server, shown('email')),
      profile:
        messageFor('profile', null, server, false) ??
        (this.tried() && profileMissing ? this.texts.errors.profile : null),
      branches:
        messageFor('branches', null, server, false) ??
        (this.tried() && branchesMissing ? this.texts.errors.branches : null),
    };
  });

  protected leave(name: string): void {
    this.touched.update((names) => new Set([...names, name]));
  }

  protected submit(): void {
    this.tried.set(true);
    const value = this.form.getRawValue();
    const branchesMissing = !this.allBranches() && this.branchIds().length === 0;
    if (this.form.invalid || !value.profileId || branchesMissing) {
      return;
    }
    this.submitted.emit({
      displayName: value.displayName.trim(),
      username: value.username.trim(),
      email: value.email.trim() || null,
      assignment: {
        profileId: value.profileId,
        allBranches: this.allBranches(),
        branchIds: this.allBranches() ? [] : this.branchIds(),
      },
    });
  }
}
