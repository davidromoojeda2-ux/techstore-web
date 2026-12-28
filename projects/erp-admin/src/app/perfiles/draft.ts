import { computed, Signal, signal, WritableSignal } from '@angular/core';
import { Catalog, CatalogModule, LimitName, Limits, Profile, ProfileContent } from './models';

export type Level = 'none' | 'view' | 'all' | 'custom';
type Codes = ReadonlySet<string>;

const LIMITS: readonly LimitName[] = [
  'discountPct',
  'voidAmount',
  'returnAmount',
  'poApprovalAmount',
];

/** «5 000»: los miles van separados por un espacio, como en los prototipos. */
export function thousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+$)/g, ' ');
}

/** El permiso de ver el módulo, requisito de los demás (RN-24). */
export function viewOf(module: CatalogModule): string | undefined {
  return module.permissions.find((permission) => permission.action === 'VIEW')?.code;
}

/**
 * Los cambios de un perfil que aún no se guardan. Vive lo que la pantalla abierta: descartar o salir
 * deja el perfil como estaba (CU-19-E15). El servidor revalida todo al guardar.
 */
export class ProfileDraft {
  private readonly saved: Codes;
  private readonly grantable: Codes;
  private readonly chosen: WritableSignal<Codes>;
  private readonly amounts: WritableSignal<Limits>;
  /** Lo escrito en un límite mientras no vale o la persona sigue en el campo. */
  private readonly typed = signal<Partial<Record<LimitName, string>>>({});
  private readonly left = signal<ReadonlySet<LimitName>>(new Set());

  readonly permissions: Signal<Codes>;
  readonly limits: Signal<Limits>;
  readonly wrong = computed(() =>
    LIMITS.filter((limit) => {
      const text = this.typed()[limit];
      return text !== undefined && this.parse(limit, text) === null;
    }),
  );
  /** Las parejas de permisos que no conviene juntar y hoy están juntas (FR-012). */
  readonly risks = computed(() =>
    this.catalog.incompatiblePairs
      .filter(({ first, second }) => this.chosen().has(first) && this.chosen().has(second))
      .map(({ label }) => label),
  );
  /** Cuántos cambios hay sin guardar: cada acción y cada límite, también mal escrito, cuenta uno. */
  readonly changes = computed(() => {
    const now = this.chosen();
    const gained = [...now].filter((code) => !this.saved.has(code)).length;
    const lost = [...this.saved].filter((code) => !now.has(code)).length;
    return (
      gained +
      lost +
      LIMITS.filter((limit) => this.limitChanged(limit) || this.wrong().includes(limit)).length
    );
  });

  constructor(
    readonly profile: Profile,
    readonly catalog: Catalog,
  ) {
    this.saved = new Set(profile.permissions);
    this.grantable = new Set(profile.grantablePermissions);
    // Nace con sus valores: la página lo crea dentro de un `computed`, donde no se puede escribir
    this.chosen = signal(this.saved);
    this.amounts = signal(profile.limits);
    this.permissions = this.chosen.asReadonly();
    this.limits = this.amounts.asReadonly();
  }

  content(): ProfileContent {
    return { permissions: [...this.chosen()], limits: this.amounts() };
  }

  reset(): void {
    this.chosen.set(this.saved);
    this.amounts.set(this.profile.limits);
    this.typed.set({});
    this.left.set(new Set());
  }

  levelOf(module: CatalogModule): Level {
    const on = module.permissions.filter(({ code }) => this.chosen().has(code));
    if (on.length === 0) {
      return 'none';
    }
    if (on.length === module.permissions.length) {
      return 'all';
    }
    return on.length === 1 && on[0].action === 'VIEW' ? 'view' : 'custom';
  }

  /** «A medida» no se elige: resulta de encender y apagar acciones. */
  canChoose(module: CatalogModule, level: Level): boolean {
    return level === 'custom'
      ? this.levelOf(module) === 'custom'
      : this.allows(this.withLevel(module, level));
  }

  setLevel(module: CatalogModule, level: Level): void {
    if (level !== 'custom') {
      this.chosen.set(this.withLevel(module, level));
    }
  }

  canToggle(module: CatalogModule, code: string): boolean {
    return this.allows(this.withAction(module, code, !this.chosen().has(code)));
  }

  toggle(module: CatalogModule, code: string, on: boolean): void {
    this.chosen.set(this.withAction(module, code, on));
  }

  changeOf(code: string): 'gained' | 'lost' | null {
    const now = this.chosen().has(code);
    if (now === this.saved.has(code)) {
      return null;
    }
    return now ? 'gained' : 'lost';
  }

  /** Si el módulo tiene algo sin guardar. */
  touches(module: CatalogModule): boolean {
    return (
      module.permissions.some(({ code }) => this.changeOf(code)) ||
      module.limits.some((limit) => this.limitChanged(limit))
    );
  }

  limitChanged(limit: LimitName): boolean {
    return this.amounts()[limit] !== this.profile.limits[limit];
  }

  maxOf(limit: LimitName): number {
    return this.profile.grantableLimits[limit];
  }

  textOf(limit: LimitName): string {
    return this.typed()[limit] ?? thousands(this.amounts()[limit]);
  }

  type(limit: LimitName, text: string): void {
    this.typed.update((typed) => ({ ...typed, [limit]: text }));
    const value = this.parse(limit, text);
    if (value !== null) {
      this.amounts.update((amounts) => ({ ...amounts, [limit]: value }));
      this.left.update((left) => new Set([...left].filter((other) => other !== limit)));
    }
  }

  leave(limit: LimitName): void {
    if (this.wrong().includes(limit)) {
      this.left.update((left) => new Set([...left, limit]));
    } else {
      this.typed.update((typed) => ({ ...typed, [limit]: undefined }));
    }
  }

  /** El error solo se ve al salir del campo, y se va en cuanto el dato vale (docs/04, regla 8). */
  shownWrong(limit: LimitName): boolean {
    return this.left().has(limit);
  }

  private parse(limit: LimitName, text: string): number | null {
    const digits = text.replace(/\s/g, '');
    return /^\d+$/.test(digits) && Number(digits) <= this.maxOf(limit) ? Number(digits) : null;
  }

  private withLevel(module: CatalogModule, level: Level): Codes {
    const next = new Set(this.chosen());
    for (const { code, action } of module.permissions) {
      if (level === 'all' || (level === 'view' && action === 'VIEW')) {
        next.add(code);
      } else {
        next.delete(code);
      }
    }
    return next;
  }

  private withAction(module: CatalogModule, code: string, on: boolean): Codes {
    const view = viewOf(module);
    if (!on && code === view) {
      return this.withLevel(module, 'none');
    }
    const next = new Set(this.chosen());
    if (on) {
      next.add(code);
      if (view) {
        next.add(view);
      }
    } else {
      next.delete(code);
    }
    return next;
  }

  /** Solo se ofrece lo que la persona puede dar o quitar entero, según el servidor. */
  private allows(next: Codes): boolean {
    const now = this.chosen();
    const changed = [...next, ...now].filter((code) => next.has(code) !== now.has(code));
    return changed.every((code) => this.grantable.has(code));
  }
}
