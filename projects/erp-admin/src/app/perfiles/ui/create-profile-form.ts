import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import texts from '@techstore/i18n';
import { ActionButton, Banner, Button, FieldControl, fill, FormField } from '@techstore/ui';
import { NewProfile, ProfileRow, Ref } from '../models';
import { searchKey } from './rules';

const NAME_MAX = 60;

/** El nombre de un perfil nuevo y de cuál copia sus permisos, si copia (FR-007). */
@Component({
  selector: 'erp-create-profile-form',
  imports: [ActionButton, Banner, Button, FieldControl, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './create-profile-form.html',
  styleUrl: './forms.scss',
})
export class CreateProfileForm {
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>('field');

  readonly profiles = input.required<readonly ProfileRow[]>();
  /** El perfil que se duplica. */
  readonly source = input<Ref | null>(null);
  readonly serverErrors = input<Readonly<Record<string, string>>>({});
  readonly problem = input<string | null>(null);
  readonly busy = input(false);
  readonly submitted = output<NewProfile>();
  readonly cancelled = output();

  protected readonly texts = texts.profiles;
  protected readonly max = NAME_MAX;
  protected readonly name = linkedSignal(() => {
    const source = this.source();
    return source
      ? fill(this.texts.createDialog.copyName, { name: source.name }).slice(0, NAME_MAX)
      : '';
  });
  protected readonly copyFromId = linkedSignal(() => this.source()?.id ?? '');
  protected readonly left = signal(false);
  /** El rechazo del servidor vale para el nombre enviado, no para el que se escribe después. */
  private readonly sent = signal('');

  /** Solo se copia de uno activo, o del que se está duplicando. */
  protected readonly options = computed(() =>
    this.profiles().filter((profile) => profile.active || profile.id === this.source()?.id),
  );

  private readonly wrong = computed(() => {
    const key = searchKey(this.name());
    if (!key) {
      return this.texts.errors.name;
    }
    const same = this.profiles().find((profile) => searchKey(profile.name) === key);
    return same ? fill(this.texts.errors.exists, { name: same.name }) : null;
  });
  protected readonly incomplete = computed(() => this.wrong() !== null);
  protected readonly nameError = computed(() => {
    const code = this.serverErrors()['name'];
    if (code && this.name().trim() === this.sent()) {
      return code === 'PROFILE_NAME_EXISTS'
        ? this.texts.errors.PROFILE_NAME_EXISTS
        : this.texts.errors.name;
    }
    return this.left() ? this.wrong() : null;
  });
  protected readonly copyError = computed(() =>
    this.serverErrors()['copyFromId'] ? this.texts.errors.copyFromId : null,
  );

  protected submit(event: Event): void {
    event.preventDefault();
    if (this.incomplete()) {
      this.left.set(true);
      this.field().nativeElement.focus();
    } else {
      this.sent.set(this.name().trim());
      this.submitted.emit({ name: this.sent(), copyFromId: this.copyFromId() || null });
    }
  }
}
