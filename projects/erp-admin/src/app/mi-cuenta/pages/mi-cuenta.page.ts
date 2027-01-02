import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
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
import { CodePurpose, MySession, NewClientNotice } from '../models';
import { LimitRow, MyAccess } from '../ui/my-access';
import { MySessions } from '../ui/my-sessions';
import { NewClient } from '../ui/new-client';
import { PhoneCodeForm } from '../ui/phone-code-form';
import { problemOf } from '../ui/rules';

/** El aviso ya no es como se ve: otra ventana lo respondió, o aquí no se puede. */
const STALE_NOTICE = ['NOTICE_NOT_FOUND', 'NOTICE_NEEDS_KNOWN_CLIENT'];
const LIMITS = ['discountPct', 'voidAmount', 'returnAmount', 'poApprovalAmount'] as const;

/**
 * Mi cuenta (CU-08, historias 5 y 7): cómo entra la persona, dónde tiene abierta su cuenta y lo que
 * puede hacer. La contraseña y el celular nuevos se escriben en la página de ingreso, nunca aquí.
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
    MySessions,
    NewClient,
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
  private readonly mySessions = viewChild.required(MySessions);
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

  /** Entraron desde un equipo nuevo y falta que lo revise. Llega con los accesos (research R27). */
  protected readonly notice = computed(() => this.access.authorization()?.newClientNotice ?? null);
  /** Cerrar una sesión o responder el aviso. */
  protected readonly answering = new Saving();
  protected readonly closing = signal<string | null>(null);
  protected readonly confirming = signal(false);
  /** «No fui yo»: la ventana que lleva a cambiar la contraseña. */
  protected readonly rejecting = signal(false);
  protected readonly rejectProblem = computed(() => problemOf(this.answering.rejection()));

  constructor() {
    this.store.load();
    this.store.loadSessions();
    let known = this.notice()?.id;
    effect(() => {
      const id = this.notice()?.id;
      if (id && id !== known) {
        this.store.loadSessions();
      }
      known = id;
    });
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
    this.afterRender(() => this.codeForm()?.focus());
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
      this.afterRender(() => this.codeSwitch()?.focus());
    }
    if (this.saving.rejection()) {
      this.codeForm()?.focus();
    }
  }

  protected reloadSessions(): void {
    this.store.loadSessions();
    this.mySessions().focus();
  }

  protected async closeSession(session: MySession): Promise<void> {
    const state = this.store.sessions();
    const others = state.status === 'ready' ? state.sessions.filter(({ current }) => !current) : [];
    this.closing.set(session.key);
    const closed = await this.answering.run(() => this.store.closeSession(session.key));
    this.closing.set(null);
    if (closed) {
      this.toasts.show(this.own.sessions.closed);
      this.afterRender(() => this.mySessions().focus(others.indexOf(session)));
    }
  }

  protected async confirmClient({ id }: NewClientNotice): Promise<void> {
    this.confirming.set(true);
    const done = await this.answering.run(() => this.store.confirmClient(id));
    if (done || this.noticeIsStale()) {
      await this.access.renew();
      this.afterRender(() => this.mySessions().focus());
    }
    this.confirming.set(false);
    if (done) {
      this.toasts.show(this.own.newClient.confirmed);
    }
  }

  protected askPassword(): void {
    this.answering.clear();
    this.rejecting.set(true);
  }

  protected cancelRejection(): void {
    if (!this.answering.busy() && !this.leaving()) {
      this.answering.clear();
      this.rejecting.set(false);
    }
  }

  protected async rejectClient(): Promise<void> {
    const id = this.notice()?.id;
    if (!id) {
      // Lo respondió en otra ventana mientras esta seguía abierta
      this.rejecting.set(false);
      return;
    }
    await this.leaveTo('password', () => this.store.rejectClient(id), this.answering);
    if (this.noticeIsStale()) {
      this.rejecting.set(false);
      await this.access.renew();
      this.afterRender(() => this.mySessions().focus());
    }
  }

  private noticeIsStale(): boolean {
    return STALE_NOTICE.includes(this.answering.rejection()?.code ?? '');
  }

  private afterRender(action: () => void): void {
    afterNextRender(action, { injector: this.injector });
  }

  private async leaveTo(
    what: 'password' | 'phone',
    start: () => Promise<Outcome<string>>,
    saving = this.saving,
  ): Promise<void> {
    this.leaving.set(what);
    const url = await saving.run(start);
    if (url) {
      this.browser.go(url);
    } else {
      this.leaving.set(null);
    }
  }
}
