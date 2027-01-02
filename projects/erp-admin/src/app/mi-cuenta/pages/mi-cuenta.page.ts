import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { Access, Browser, Outcome, Saving, Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import {
  ActionButton,
  Banner,
  Button,
  Dialog,
  ErrorState,
  fill,
  Loading,
  PageHeader,
  Switch,
  thousands,
  Toasts,
} from '@techstore/ui';
import { MiCuentaStore } from '../data/mi-cuenta.store';
import { CodePurpose } from '../models';
import { LimitRow, MyAccess } from '../ui/my-access';
import { PhoneCodeForm } from '../ui/phone-code-form';
import { problemOf } from '../ui/rules';

const LIMITS = ['discountPct', 'voidAmount', 'returnAmount', 'poApprovalAmount'] as const;

/**
 * Mi cuenta (CU-08, historia 5): cómo entra la persona y lo que puede hacer. La contraseña y el
 * celular nuevos se escriben en la página de ingreso, nunca aquí.
 */
@Component({
  selector: 'erp-mi-cuenta-page',
  imports: [
    ActionButton,
    Banner,
    Button,
    Dialog,
    ErrorState,
    Loading,
    MyAccess,
    PageHeader,
    PhoneCodeForm,
    Switch,
  ],
  providers: [MiCuentaStore],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './mi-cuenta.page.html',
  styleUrl: './mi-cuenta.page.scss',
})
export class MiCuentaPage {
  private readonly header = viewChild.required(PageHeader);
  private readonly codeSwitch = viewChild(Switch);
  private readonly codeForm = viewChild(PhoneCodeForm);
  private readonly access = inject(Access);
  private readonly browser = inject(Browser);
  private readonly toasts = inject(Toasts);
  private readonly injector = inject(Injector);

  protected readonly store = inject(MiCuentaStore);
  protected readonly session = inject(Session);
  protected readonly texts = texts;
  protected readonly own = texts.account;

  protected readonly modules = computed(() => this.access.modules().map(({ name }) => name));
  /** El mayor de sus sucursales (RN-23); los que valen 0 no se muestran. */
  protected readonly limits = computed((): readonly LimitRow[] => {
    const branches = this.access.authorization()?.branches ?? [];
    const { editor, reviewDialog } = texts.profiles;
    return LIMITS.flatMap((name) => {
      const value = Math.max(0, ...branches.map((branch) => branch.limits[name] ?? 0));
      const template = name === 'discountPct' ? reviewDialog.percent : reviewDialog.amount;
      return value
        ? [{ label: editor.limits[name], value: fill(template, { value: thousands(value) }) }]
        : [];
    });
  });

  /** La ventana abierta, si hay una. */
  protected readonly asking = signal<CodePurpose | null>(null);
  protected readonly saving = new Saving();
  /** Ya se va a la página de ingreso: nada se puede tocar otra vez. */
  protected readonly leaving = signal<'password' | 'phone' | null>(null);
  protected readonly problem = computed(() =>
    this.asking() ? null : problemOf(this.saving.rejection()),
  );

  constructor() {
    this.store.load();
  }

  protected retry(): void {
    this.store.load();
    this.header().focus();
  }

  protected async changePassword(): Promise<void> {
    await this.leaveTo('password', () => this.store.startPassword());
  }

  /** Encender lleva a conectar el celular; apagar pide antes un código. */
  protected async switchCode(on: boolean): Promise<void> {
    if (on) {
      await this.leaveTo('phone', () => this.store.startPhone());
    } else {
      this.ask('turnOff');
    }
  }

  protected ask(purpose: CodePurpose): void {
    this.saving.clear();
    this.asking.set(purpose);
    afterNextRender(() => this.codeForm()?.focus(), { injector: this.injector });
  }

  protected close(): void {
    if (!this.saving.busy() && !this.leaving()) {
      this.saving.clear();
      this.asking.set(null);
    }
  }

  protected async useCode(code: string): Promise<void> {
    if (this.asking() === 'changePhone') {
      await this.leaveTo('phone', () => this.store.startPhone(code));
    } else if (await this.saving.run(() => this.store.turnOffCode(code))) {
      this.asking.set(null);
      this.toasts.show(this.own.turnOff.done);
      afterNextRender(() => this.codeSwitch()?.focus(), { injector: this.injector });
    }
    if (this.saving.rejection()) {
      this.codeForm()?.focus();
    }
  }

  private async leaveTo(
    what: 'password' | 'phone',
    start: () => Promise<Outcome<string>>,
  ): Promise<void> {
    this.leaving.set(what);
    const url = await this.saving.run(start);
    if (url) {
      this.browser.go(url);
    } else {
      this.leaving.set(null);
    }
  }
}
