import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { Access, Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import {
  Banner,
  Button,
  EmptyState,
  ErrorState,
  fill,
  Loading,
  MenuItem,
  momentOf,
  SideMenu,
  Toaster,
} from '@techstore/ui';
import { filter, map } from 'rxjs';
import { MODULES } from './modules';

const HOME: MenuItem = { icon: 'home', label: texts.menu.home, link: '/' };
const ACCOUNT: MenuItem = { icon: 'person', label: texts.menu.account, link: '/mi-cuenta' };

/**
 * Marco de las pantallas con sesión: el menú de cada persona y el contenido. Si la sesión se
 * cierra o no hay perfil, la pantalla sale entera y con ella sus datos (H1-E13, FR-005).
 */
@Component({
  selector: 'erp-shell',
  imports: [
    Banner,
    Button,
    EmptyState,
    ErrorState,
    Loading,
    RouterLink,
    RouterOutlet,
    SideMenu,
    Toaster,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  private readonly modules = inject(MODULES);
  private readonly router = inject(Router);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly checking = signal(true);

  protected readonly access = inject(Access);
  protected readonly session = inject(Session);
  protected readonly texts = texts;
  protected readonly view = computed(() => {
    if (this.session.closing()) {
      return 'closing';
    }
    if (this.session.closeFailure()) {
      return 'closeFailed';
    }
    if (this.access.authorization() && !this.access.withoutProfile()) {
      return 'content';
    }
    if (this.checking()) {
      return 'checking';
    }
    return this.access.failure() ? 'failed' : 'withoutProfile';
  });
  /** Inicio es de toda persona con cuenta; los demás, los que abre alguno de sus perfiles (FR-002). */
  protected readonly menu = computed((): readonly MenuItem[] => {
    if (this.view() !== 'content') {
      return [HOME];
    }
    const allowed = this.access.modules().flatMap(({ code, name, group }): MenuItem[] => {
      const found = this.modules.find((module) => module.code === code);
      return found?.screen
        ? [
            {
              icon: found.screen.icon,
              label: name,
              link: `/${found.path}`,
              group: group ?? undefined,
            },
          ]
        : [];
    });
    return [HOME, ...allowed];
  });

  /** Con la sesión cerrándose o sin accesos conocidos no lleva a ninguna parte. */
  protected readonly account = computed(() => (this.view() === 'content' ? ACCOUNT : undefined));

  private readonly url = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );
  /**
   * Entraron a su cuenta desde un equipo nuevo (CU-08-E59): sale en todas las páginas hasta que lo
   * revise. En Mi cuenta no se repite: ahí está la pregunta.
   */
  protected readonly newClient = computed(() => {
    const notice = this.access.authorization()?.newClientNotice;
    if (!notice || this.url().split(/[?#]/)[0] === ACCOUNT.link) {
      return null;
    }
    const { strip, here, when } = texts.newClient;
    return fill(notice.current ? here : strip, {
      client: notice.client,
      when: momentOf(notice.occurredAt, when),
    });
  });
  protected readonly accountLink = ACCOUNT.link;

  constructor() {
    void this.access.ready().then(() => this.checking.set(false));
    this.reviewAddressOnChange();
    // El botón pulsado desaparece: sin esto el teclado volvería al principio de la página
    effect(() => {
      if (this.session.closing()) {
        this.focusContent();
      }
    });
  }

  protected checkAgain(): void {
    this.checking.set(true);
    this.focusContent();
    void this.access.refresh().then(() => this.checking.set(false));
  }

  /** La sesión pudo cerrarse aunque la respuesta se perdiera: el servidor lo dirá. */
  protected keepOpen(): void {
    this.session.keepOpen();
    this.checkAgain();
  }

  /**
   * Con otros permisos, la dirección abierta puede dejar de ser suya, o empezar a serlo. Si sigue
   * igual, el enrutador conserva la pantalla con lo que tenga escrito. Si estaba abriendo otra
   * página, revisa esa: no le deshace el toque.
   */
  private reviewAddressOnChange(): void {
    let known = this.access.authorization();
    effect(() => {
      const current = this.access.authorization();
      if (current !== known) {
        const opening = untracked(this.router.currentNavigation);
        void this.router.navigateByUrl(opening?.extractedUrl ?? this.router.url, {
          ...opening?.extras,
          onSameUrlNavigation: 'reload',
        });
      }
      known = current;
    });
  }

  private focusContent(): void {
    this.main().nativeElement.focus();
  }
}
