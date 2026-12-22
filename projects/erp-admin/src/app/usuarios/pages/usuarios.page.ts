import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Access, HasPermission } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Button, Dialog, FieldControl, FilterBar, FormField, PageHeader } from '@techstore/ui';
import { PAGE_SIZE, UsuariosStore } from '../data/usuarios.store';
import {
  AssignmentDraft,
  CreatedUser,
  NewUser,
  ProfilesPreview,
  Ref,
  Rejection,
  UserData,
} from '../models';
import { AssignProfilesForm } from '../ui/assign-profiles-form';
import { CreateUserForm } from '../ui/create-user-form';
import { CreatedPassword } from '../ui/created-password';
import { fill, timeOf } from '../ui/rules';
import { UserDataForm } from '../ui/user-data-form';
import { UserList } from '../ui/user-list';
import { UserPanel } from '../ui/user-panel';

type Open = 'none' | 'create' | 'created' | 'data' | 'assign';

/**
 * Usuarios (CU-19 historia 3): la lista, la ficha de quien se elige y, según los permisos de cada
 * persona, crear una cuenta, corregir sus datos o cambiar sus perfiles. El servidor decide cada
 * acción; aquí solo se ocultan las que no tiene.
 */
@Component({
  selector: 'erp-usuarios-page',
  imports: [
    HasPermission,
    PageHeader,
    FilterBar,
    FormField,
    FieldControl,
    Button,
    Dialog,
    UserList,
    UserPanel,
    CreatedPassword,
    CreateUserForm,
    UserDataForm,
    AssignProfilesForm,
  ],
  providers: [UsuariosStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './usuarios.page.html',
  styleUrl: './usuarios.page.scss',
})
export class UsuariosPage {
  private readonly header = viewChild.required(PageHeader);
  private readonly access = inject(Access);

  protected readonly store = inject(UsuariosStore);
  protected readonly texts = texts.users;
  protected readonly size = PAGE_SIZE;

  /** Las sucursales de quien usa la pantalla: solo en ellas puede dar perfiles (RN-28). */
  protected readonly branches = computed<readonly Ref[]>(() =>
    (this.access.authorization()?.branches ?? [])
      .map(({ id, name }) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es')),
  );

  protected readonly open = signal<Open>('none');
  protected readonly busy = signal(false);
  protected readonly rejection = signal<Rejection | null>(null);
  protected readonly created = signal<CreatedUser | null>(null);
  protected readonly preview = signal<ProfilesPreview | null | undefined>(null);
  /** La misma en cada intento del mismo formulario: un reintento nunca duplica (CU-19-E22). */
  private creationKey = crypto.randomUUID();
  private previewing = 0;

  protected readonly selected = computed(() => {
    const state = this.store.detail();
    return state.status === 'ready' ? state.user : null;
  });

  protected readonly createdHeading = computed(() =>
    fill(this.texts.created.heading, { name: this.created()?.user.displayName ?? '' }),
  );
  protected readonly dataHeading = computed(() =>
    fill(this.texts.dataDialog.heading, { name: this.selected()?.displayName ?? '' }),
  );
  protected readonly assignHeading = computed(() =>
    fill(this.texts.assignDialog.heading, { name: this.selected()?.displayName ?? '' }),
  );

  /** Lo que no es de un campo, en palabras de la tienda; el código del servidor no se muestra. */
  protected readonly problem = computed(() => {
    const rejection = this.rejection();
    if (!rejection || Object.keys(rejection.fields).length > 0) {
      return null;
    }
    const errors = this.texts.errors;
    if (rejection.code === 'USER_VERSION_CONFLICT') {
      return fill(errors.USER_VERSION_CONFLICT, {
        name: rejection.changedBy ?? '',
        time: rejection.changedAt ? timeOf(rejection.changedAt) : '',
      });
    }
    if (rejection.code && rejection.code in errors) {
      return errors[rejection.code as keyof typeof errors];
    }
    return rejection.failure.reason === 'unreachable'
      ? errors.unreachable
      : fill(errors.unexpected, { code: rejection.failure.traceId ?? '' });
  });

  protected readonly fieldErrors = computed(() => this.rejection()?.fields ?? {});

  constructor() {
    this.store.load();
    this.store.loadProfiles();
  }

  protected retry(): void {
    this.store.load();
    this.header().focus();
  }

  protected openCreate(): void {
    this.creationKey = crypto.randomUUID();
    this.show('create');
  }

  protected openData(): void {
    this.show('data');
  }

  protected openAssign(): void {
    this.preview.set(null);
    this.show('assign');
  }

  protected close(): void {
    this.open.set('none');
    this.rejection.set(null);
    this.created.set(null);
  }

  protected async create(user: NewUser): Promise<void> {
    const outcome = await this.run(() => this.store.create(user, this.creationKey));
    if (outcome) {
      this.created.set(outcome);
      this.open.set('created');
    }
  }

  protected async saveData(data: UserData): Promise<void> {
    if (await this.run(() => this.store.updateData(data))) {
      this.close();
    }
  }

  protected async checkProfiles(assignments: readonly AssignmentDraft[]): Promise<void> {
    const ask = ++this.previewing;
    this.preview.set(undefined);
    const preview = await this.store.preview(assignments);
    // Solo la última revisión cuenta: una anterior pudo llegar después
    if (ask === this.previewing) {
      this.preview.set(preview ?? null);
    }
  }

  protected async saveProfiles(change: {
    assignments: readonly AssignmentDraft[];
    reason: string;
  }): Promise<void> {
    if (await this.run(() => this.store.replaceProfiles(change.assignments, change.reason))) {
      this.close();
    }
  }

  private show(dialog: Open): void {
    this.rejection.set(null);
    this.open.set(dialog);
  }

  private async run<T>(
    save: () => Promise<{ ok: true; value: T } | { ok: false; rejection: Rejection }>,
  ): Promise<T | null> {
    this.busy.set(true);
    this.rejection.set(null);
    try {
      const outcome = await save();
      if (outcome.ok) {
        return outcome.value;
      }
      this.rejection.set(outcome.rejection);
      return null;
    } finally {
      this.busy.set(false);
    }
  }
}
