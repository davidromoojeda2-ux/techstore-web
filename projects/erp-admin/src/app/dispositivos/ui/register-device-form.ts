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
import { DeviceUse, NewDevice, OwnersState, Ref } from '../models';
import { isName, NAME_MAX } from './rules';

type Field = 'branchId' | 'ownerId' | 'name';
/** En el orden de la pantalla: el primero que falte recibe el foco. */
const FIELDS: readonly Field[] = ['branchId', 'ownerId', 'name'];
const USES: readonly DeviceUse[] = ['CAJA', 'DEPOSITO', 'CELULAR'];

/** Dónde estará el equipo, para qué se usará y su nombre; si es un celular, también de quién (FR-001). */
@Component({
  selector: 'erp-register-device-form',
  imports: [ActionButton, Banner, Button, FieldControl, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register-device-form.html',
  styleUrl: './register-device-form.scss',
})
export class RegisterDeviceForm {
  private readonly form = viewChild.required<ElementRef<HTMLElement>>('form');

  /** Solo las sucursales donde puede registrar equipos. */
  readonly branches = input.required<readonly Ref[]>();
  readonly owners = input.required<OwnersState>();
  readonly serverErrors = input<Readonly<Record<string, string>>>({});
  readonly problem = input<string | null>(null);
  readonly busy = input(false);
  /** Hacen falta las personas de esa sucursal. */
  readonly ownersNeeded = output<string>();
  readonly ownerSearch = output<{ branchId: string; query: string }>();
  readonly submitted = output<NewDevice>();
  readonly cancelled = output();

  protected readonly texts = texts.devices.form;
  protected readonly retry = texts.failures.retry;
  protected readonly max = NAME_MAX;
  protected readonly uses = USES;
  /** Con una sola, ya viene elegida; si la lista cambia, sigue la que eligió. */
  protected readonly branchId = linkedSignal<readonly Ref[], string>({
    source: this.branches,
    computation: (branches, previous) =>
      branches.find(({ id }) => id === previous?.value)?.id ??
      (branches.length === 1 ? branches[0].id : ''),
  });
  protected readonly use = signal<DeviceUse>('CAJA');
  protected readonly isPhone = computed(() => this.use() === 'CELULAR');
  /** Las de la sucursal elegida; sin sucursal, nadie. */
  protected readonly branchOwners = computed<OwnersState>(() =>
    this.branchId() ? this.owners() : { status: 'ready', items: [], many: false },
  );
  protected readonly name = signal('');
  protected readonly ownerId = signal('');
  /** La primera opción de la lista dice en qué está: cargando, vacía o lista para elegir. */
  protected readonly ownerPick = computed(() => {
    const { status, items } = this.owners();
    if (!this.branchId()) {
      return this.texts.branchPick;
    }
    if (status === 'loading') {
      return this.texts.ownerLoading;
    }
    return status === 'ready' && items.length === 0 ? this.texts.ownerNone : this.texts.ownerPick;
  });
  private readonly left = signal<ReadonlySet<Field>>(new Set());
  /** El rechazo del servidor vale para lo enviado, no para lo que se cambia después. */
  private readonly sent = signal('');

  private readonly draft = computed<NewDevice>(() => ({
    branchId: this.branchId(),
    use: this.use(),
    name: this.name().trim(),
    ownerId: this.isPhone() ? this.ownerId() : null,
  }));

  private readonly wrong = computed<Partial<Record<Field, string>>>(() => {
    const { branchId, name, ownerId } = this.draft();
    const errors: Readonly<Record<string, string>> = texts.devices.errors;
    const server = this.sent() === JSON.stringify(this.draft()) ? this.serverErrors() : {};
    const complete = {
      branchId: branchId !== '',
      ownerId: ownerId !== '',
      name: isName(name),
    };
    const branch = this.branches().find(({ id }) => id === branchId)?.name ?? '';
    return Object.fromEntries(
      FIELDS.filter((field) => field in server || !complete[field]).map((field) => [
        field,
        fill(errors[server[field]] ?? errors[field], { branch }),
      ]),
    );
  });

  protected readonly incomplete = computed(() => Object.keys(this.wrong()).length > 0);
  /** Lo que falta se señala al salir del campo o al intentar enviar; lo que rechazó el servidor, siempre. */
  protected readonly shown = computed<Partial<Record<Field, string>>>(() =>
    Object.fromEntries(
      Object.entries(this.wrong()).filter(([field]) => this.left().has(field as Field)),
    ),
  );

  protected leave(field: Field): void {
    this.left.update((fields) => new Set([...fields, field]));
  }

  protected chooseBranch(branchId: string): void {
    this.branchId.set(branchId);
    this.chooseOwner('');
    this.askOwners();
  }

  protected chooseUse(use: string): void {
    this.use.set(use as DeviceUse);
    this.chooseOwner('');
    this.askOwners();
  }

  /** Propone el nombre, que se puede cambiar; el que escribió la persona no se toca. */
  protected chooseOwner(ownerId: string): void {
    const proposed = this.proposedName();
    this.ownerId.set(ownerId);
    if (this.name() === proposed) {
      this.name.set(this.proposedName());
    }
  }

  protected askOwners(): void {
    if (this.isPhone() && this.branchId()) {
      this.ownersNeeded.emit(this.branchId());
    }
  }

  protected submit(event: Event): void {
    event.preventDefault();
    // Desde aquí también se señala lo que rechace el servidor
    this.left.set(new Set(FIELDS));
    const first = FIELDS.find((field) => field in this.wrong());
    if (first) {
      this.form().nativeElement.querySelector<HTMLElement>(`[data-field=${first}]`)?.focus();
      return;
    }
    this.sent.set(JSON.stringify(this.draft()));
    this.submitted.emit(this.draft());
  }

  private proposedName(): string {
    const owner = this.owners().items.find(({ id }) => id === this.ownerId());
    return owner ? fill(this.texts.phoneName, { name: owner.name }).slice(0, NAME_MAX) : '';
  }
}
