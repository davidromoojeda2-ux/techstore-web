import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Access, HasPermission, Saving } from '@techstore/auth';
import texts from '@techstore/i18n';
import {
  Banner,
  Button,
  Dialog,
  FieldControl,
  FilterBar,
  FormField,
  PageHeader,
  Toasts,
  fill,
} from '@techstore/ui';
import { PAGE_SIZE, UsuariosStore } from '../data/usuarios.store';
import { AssignmentDraft, CreatedUser, NewUser, ProfilesPreview, Ref, UserData } from '../models';
import { AssignProfilesForm } from '../ui/assign-profiles-form';
import { CreateUserForm } from '../ui/create-user-form';
import { CreatedPassword } from '../ui/created-password';
import { blockedBy, outdatedBy } from '../ui/rules';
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
    NgTemplateOutlet,
    Banner,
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
  private readonly loadButton = viewChild<unknown, ElementRef<HTMLElement>>('loadButton', {
    read: ElementRef,
  });
  private readonly access = inject(Access);
  private readonly toasts = inject(Toasts);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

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
  protected readonly saving = new Saving();
  protected readonly created = signal<CreatedUser | null>(null);
  protected readonly preview = signal<ProfilesPreview | null | undefined>(null);
  /** Por qué el servidor no aceptaría los perfiles elegidos (CU-19-E27, CU-19-E28). */
  protected readonly blocked = signal<string | null>(null);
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

  /** Quién guardó antes esta cuenta: la ventana ofrece cargar su versión (CU-19-E31). */
  protected readonly outdated = computed(() => outdatedBy(this.saving.rejection()));
  protected readonly loadTheirs = texts.failures.loadTheirs;

  /** Lo que no es de un campo, en palabras de la tienda; el código del servidor no se muestra. */
  protected readonly problem = computed(() => {
    const rejection = this.saving.rejection();
    if (!rejection || this.outdated() || Object.keys(rejection.fields).length > 0) {
      return null;
    }
    const errors = this.texts.errors;
    if (rejection.code && rejection.code in errors) {
      return errors[rejection.code as keyof typeof errors];
    }
    return rejection.failure.reason === 'unreachable'
      ? errors.unreachable
      : fill(errors.unexpected, { code: rejection.failure.traceId ?? '' });
  });

  protected readonly fieldErrors = computed(() => this.saving.rejection()?.fields ?? {});

  constructor() {
    this.store.load();
    this.store.loadProfiles();
  }

  protected retry(): void {
    this.store.load();
    this.header().focus();
  }

  /** Cierra la ventana y muestra la cuenta como la dejó la otra persona. */
  protected reload(userId: string): void {
    this.close();
    this.store.choose(userId);
    this.store.load();
    // Mientras la ventana se ve, nada de fuera puede recibir el foco
    afterNextRender(() => this.header().focus(), { injector: this.injector });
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

  /** Mientras guarda no se cierra: la respuesta caería en la ficha de otra persona. */
  protected close(): void {
    if (this.saving.busy()) {
      return;
    }
    this.open.set('none');
    this.saving.clear();
    this.created.set(null);
  }

  protected async create(user: NewUser): Promise<void> {
    const outcome = await this.saving.run(() => this.store.create(user, this.creationKey));
    if (outcome) {
      this.created.set(outcome);
      this.open.set('created');
    }
  }

  protected async saveData(data: UserData): Promise<void> {
    const user = await this.saving.run(() => this.store.updateData(data));
    if (user) {
      this.close();
      this.toasts.show(fill(this.texts.dataDialog.saved, { name: user.displayName }));
    } else {
      this.showConflict();
    }
  }

  protected async checkProfiles(assignments: readonly AssignmentDraft[]): Promise<void> {
    const ask = ++this.previewing;
    // Lo que se rechazó ya no es lo elegido; un choque sigue hasta cargar la otra versión
    if (!this.outdated()) {
      this.saving.clear();
    }
    this.preview.set(undefined);
    this.blocked.set(null);
    const outcome = await this.store.preview(assignments);
    // Solo la última revisión cuenta: una anterior pudo llegar después
    if (ask === this.previewing) {
      this.preview.set(outcome.ok ? outcome.value : null);
      this.blocked.set(outcome.ok ? null : blockedBy(outcome.rejection));
    }
  }

  protected async saveProfiles(change: {
    assignments: readonly AssignmentDraft[];
    reason: string;
  }): Promise<void> {
    const user = await this.saving.run(() =>
      this.store.replaceProfiles(change.assignments, change.reason),
    );
    if (user) {
      this.close();
      this.toasts.show(fill(this.texts.assignDialog.saved, { name: user.displayName }));
    } else {
      this.showConflict();
    }
  }

  /** El aviso va arriba y la ventana es larga: el foco la lleva hasta él. */
  private showConflict(): void {
    if (this.outdated() && !this.destroyRef.destroyed) {
      afterNextRender(() => this.loadButton()?.nativeElement.focus(), { injector: this.injector });
    }
  }

  private show(dialog: Open): void {
    this.saving.clear();
    this.open.set(dialog);
  }
}
