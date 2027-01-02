import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Access, HasPermission, Saving } from '@techstore/auth';
import texts from '@techstore/i18n';
import {
  ActionButton,
  Banner,
  Button,
  Dialog,
  EmptyState,
  fill,
  PageHeader,
  Toasts,
} from '@techstore/ui';
import { DispositivosStore } from '../data/dispositivos.store';
import { Decision, DeviceCode, DeviceDetail, NewDevice, Ref } from '../models';
import { DeviceCodeView } from '../ui/device-code';
import { DeviceList } from '../ui/device-list';
import { DevicePanel } from '../ui/device-panel';
import { DeviceWords } from '../ui/device-words';
import { RegisterDeviceForm } from '../ui/register-device-form';
import { problemOf } from '../ui/rules';

/**
 * Dispositivos (CU-08, historia 1): la lista de equipos, la ficha del que se elige y registrar otro
 * con un código. Cuando un equipo lo usa, la misma ventana muestra sus tres palabras para aprobarlo.
 */
@Component({
  selector: 'erp-dispositivos-page',
  imports: [
    ActionButton,
    Banner,
    Button,
    Dialog,
    EmptyState,
    HasPermission,
    PageHeader,
    DeviceCodeView,
    DeviceList,
    DevicePanel,
    DeviceWords,
    RegisterDeviceForm,
  ],
  providers: [DispositivosStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dispositivos.page.html',
  styleUrl: './dispositivos.page.scss',
})
export class DispositivosPage {
  private readonly header = viewChild.required(PageHeader);
  private readonly registerFirst = viewChild<unknown, ElementRef<HTMLElement>>('registerFirst', {
    read: ElementRef,
  });
  private readonly panel = viewChild(DevicePanel);
  private readonly words = viewChild<DeviceWords>('arrivedWords');
  private readonly codeView = viewChild(DeviceCodeView);
  private readonly access = inject(Access);
  private readonly toasts = inject(Toasts);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);

  protected readonly store = inject(DispositivosStore);
  protected readonly texts = texts.devices;

  /** Donde puede registrar equipos (CU-08-E10). */
  protected readonly branches = computed<readonly Ref[]>(() =>
    (this.access.authorization()?.branches ?? [])
      .filter(({ id }) => this.access.can('device:create', id))
      .map(({ id, name }) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es')),
  );
  protected readonly empty = computed(() => {
    const state = this.store.list();
    return state.status === 'ready' && state.page.total === 0;
  });
  protected readonly canCreate = computed(() => this.access.can('device:create'));

  protected readonly registering = signal(false);
  /** Lo que se registra y su código, mientras está a la vista. */
  private readonly asked = signal<NewDevice | null>(null);
  protected readonly code = signal<DeviceCode | null>(null);
  protected readonly saving = new Saving();
  protected readonly fieldErrors = computed(() => this.saving.rejection()?.fields ?? {});
  /** El error de un campo se ve junto a él; aquí, los demás. */
  protected readonly formProblem = computed(() =>
    Object.keys(this.fieldErrors()).length > 0 ? null : problemOf(this.saving.rejection()),
  );
  /** Con el código a la vista ya no hay campos donde señalar el error. */
  protected readonly codeProblem = computed(() => {
    const rejection = this.saving.rejection();
    // El equipo ya llegó: en un momento la ventana muestra sus palabras
    return rejection?.code === 'DEVICE_CODE_USED' ? null : problemOf(rejection, this.askedBranch());
  });

  protected readonly decision = new Saving();
  private readonly decided = signal<{
    decision: Decision;
    deviceId: string;
    /** Se decidió en la ventana y no en la ficha. */
    inDialog: boolean;
  } | null>(null);
  /** Solo si se decidió sobre el equipo que se ve: mientras responde se puede elegir otro. */
  private readonly decidedHere = computed(() => {
    const decided = this.decided();
    return decided?.deviceId === this.store.selectedId() ? decided : null;
  });
  protected readonly deciding = computed(() =>
    this.decision.busy() ? (this.decidedHere()?.decision ?? null) : null,
  );
  protected readonly decisionProblem = computed(() =>
    this.decidedHere() ? problemOf(this.decision.rejection()) : null,
  );

  private readonly askedBranch = computed(
    () => this.branches().find(({ id }) => id === this.asked()?.branchId)?.name ?? '',
  );
  protected readonly heading = computed(() => {
    const device = this.store.arrived();
    if (device) {
      return fill(this.texts.arrived.heading, { name: device.name, branch: device.branch.name });
    }
    return this.code()
      ? fill(this.texts.code.heading, {
          name: this.asked()?.name ?? '',
          branch: this.askedBranch(),
        })
      : this.texts.form.heading;
  });

  constructor() {
    this.store.load();
    effect(() => {
      const device = this.store.arrived();
      if (device) {
        untracked(() => this.welcome(device));
      }
    });
    effect(() => {
      // Con y sin equipos el botón de registrar es otro: quien estaba en él no pierde el teclado
      this.empty();
      if (this.document.activeElement !== this.document.body) {
        untracked(() => this.keepFocus());
      }
    });
  }

  protected retry(): void {
    this.store.load();
    this.header().focus();
  }

  protected openForm(): void {
    this.saving.clear();
    this.registering.set(true);
  }

  protected close(): void {
    const decidingInDialog = this.decision.busy() && this.decided()?.inDialog;
    if (!this.saving.busy() && !decidingInDialog) {
      this.dismiss();
    }
  }

  private welcome(device: DeviceDetail): void {
    this.saving.clear();
    if (device.status === 'PENDING') {
      // La ventana cambió sola: el foco va a las palabras, nunca a «aprobar»
      afterNextRender(() => this.words()?.focus(), { injector: this.injector });
    } else {
      // Otra persona ya decidió: no hay palabras que comparar y la ficha de atrás lo cuenta
      this.dismiss();
    }
  }

  private dismiss(): void {
    this.store.stopWatching();
    this.registering.set(false);
    this.code.set(null);
    this.asked.set(null);
    this.saving.clear();
    this.keepFocus();
  }

  protected async generate(device: NewDevice): Promise<void> {
    // El código anterior ya venció: su última consulta no debe cerrar la ventana del nuevo
    this.store.stopWatching();
    this.asked.set(device);
    const code = await this.saving.run(() => this.store.create(device));
    if (code && !this.destroyRef.destroyed) {
      this.code.set(code);
      this.store.watch(code);
    } else {
      this.keepFocus();
    }
  }

  protected async again(): Promise<void> {
    const device = this.asked();
    if (device) {
      await this.generate(device);
    }
  }

  protected async cancelCode({ id }: DeviceCode): Promise<void> {
    const name = this.asked()?.name ?? '';
    const outcome = await this.saving.run(async () => {
      const cancelled = await this.store.cancelCode(id);
      return cancelled.ok ? { ok: true, value: true } : cancelled;
    });
    if (outcome) {
      this.close();
      this.toasts.show(fill(this.texts.code.cancelled, { name }));
    } else {
      this.keepFocus();
    }
  }

  protected async decide(decision: Decision): Promise<void> {
    const inDialog = this.store.arrived() !== null;
    this.decided.set({ decision, deviceId: this.store.selectedId() ?? '', inDialog });
    const device = await this.decision.run(() => this.store.decide(decision));
    if (device) {
      const { approved, rejected } = this.texts.panel;
      this.toasts.show(
        fill(decision === 'approve' ? approved : rejected, {
          name: device.name,
          branch: device.branch.name,
        }),
      );
    }
    // Si otra persona decidió antes, la ficha de atrás ya dice quién
    const settled = device || this.decision.rejection()?.code === 'DEVICE_ALREADY_DECIDED';
    if (inDialog && settled) {
      this.close();
    } else {
      this.keepFocus();
    }
  }

  /**
   * Si lo que tenía el teclado ya no está, sigue en la ventana; sin ella, en el botón de registrar
   * el primer equipo, en la ficha o en el título.
   */
  private keepFocus(): void {
    if (this.destroyRef.destroyed) {
      return;
    }
    afterNextRender(
      () => {
        if (this.document.activeElement === this.document.body) {
          const page = this.store.selectedId() ? this.panel() : this.header();
          const behind = this.registerFirst()?.nativeElement ?? page;
          (this.registering() ? (this.words() ?? this.codeView()) : behind)?.focus();
        }
      },
      { injector: this.injector },
    );
  }
}
