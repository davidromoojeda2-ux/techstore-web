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
import { Router, RouterOutlet } from '@angular/router';
import { Access, Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  MenuItem,
  SideMenu,
  Toaster,
} from '@techstore/ui';
import { MODULES } from './modules';

const HOME: MenuItem = { icon: 'home', label: texts.menu.home, link: '/' };
const ACCOUNT: MenuItem = { icon: 'person', label: texts.menu.account, link: '/mi-cuenta' };

/**
 * Marco de las pantallas con sesión: el menú de cada persona y el contenido. Si la sesión se
 * cierra o no hay perfil, la pantalla sale entera y con ella sus datos (H1-E13, FR-005).
 */
@Component({
  selector: 'erp-shell',
  imports: [Button, EmptyState, ErrorState, Loading, RouterOutlet, SideMenu, Toaster],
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
