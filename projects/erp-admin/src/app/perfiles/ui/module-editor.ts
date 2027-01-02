import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  input,
  viewChildren,
} from '@angular/core';
import texts from '@techstore/i18n';
import {
  Badge,
  FieldControl,
  fill,
  FormField,
  LevelOption,
  LevelPicker,
  Switch,
  thousands,
} from '@techstore/ui';
import { Level, ProfileDraft } from '../draft';
import { CatalogModule, CatalogPermission, LimitName } from '../models';

const LEVELS: readonly Level[] = ['none', 'view', 'all', 'custom'];

/**
 * Un módulo del perfil: su nivel, cada acción con su interruptor y sus límites (FR-008, FR-010).
 * Escribe en el borrador; nada llega al servidor hasta guardar.
 */
@Component({
  selector: 'erp-module-editor',
  imports: [Badge, FieldControl, FormField, LevelPicker, Switch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './module-editor.html',
  styleUrl: './module-editor.scss',
})
export class ModuleEditor {
  private readonly fields = viewChildren<ElementRef<HTMLInputElement>>('limit');

  readonly draft = input.required<ProfileDraft>();
  readonly module = input.required<CatalogModule>();

  protected readonly texts = texts.profiles.editor;

  protected readonly level = computed(() => this.draft().levelOf(this.module()));
  protected readonly levels = computed<readonly LevelOption[]>(() =>
    LEVELS.filter((level) => level !== 'view' || this.module().permissions.length > 1).map(
      (value) => ({
        value,
        label: this.texts.levels[value],
        disabled: !this.draft().canChoose(this.module(), value),
      }),
    ),
  );
  protected readonly levelLabel = computed(() =>
    fill(this.texts.level, { module: this.module().name }),
  );
  protected readonly allSensitive = computed(() =>
    this.module().permissions.every((permission) => permission.sensitive),
  );

  /** Por qué hay interruptores apagados en un perfil que sí se puede cambiar. */
  protected readonly note = computed(() => {
    const { administrator, grantablePermissions } = this.draft().profile;
    const fixed = this.module().permissions.filter(
      ({ code }) => !grantablePermissions.includes(code),
    );
    if (grantablePermissions.length === 0 || fixed.length === 0) {
      return null;
    }
    if (administrator) {
      return this.texts.keeps;
    }
    const own = fixed.filter((permission) => permission.administratorOnly);
    return own.length === 0
      ? null
      : fill(this.texts.administratorOnly, { actions: own.map(({ label }) => label).join(', ') });
  });

  /** Para corregir un límite mal escrito al tocar «Revisar cambios». */
  focusLimit(limit: LimitName): void {
    this.fields()[this.module().limits.indexOf(limit)]?.nativeElement.focus();
  }

  protected setLevel(level: string): void {
    this.draft().setLevel(this.module(), level as Level);
  }

  protected actionLabel({ label, sensitive }: CatalogPermission): string {
    return sensitive && !this.allSensitive()
      ? fill(this.texts.sensitiveAction, { action: label })
      : label;
  }

  protected limitError(limit: LimitName): string | null {
    const draft = this.draft();
    return draft.shownWrong(limit)
      ? fill(limit === 'discountPct' ? this.texts.wrongPercent : this.texts.wrongAmount, {
          max: thousands(draft.maxOf(limit)),
        })
      : null;
  }

  protected limitHint(limit: LimitName): string | undefined {
    const draft = this.draft();
    return draft.limits()[limit] === 0 && !draft.wrong().includes(limit)
      ? this.texts.cannot
      : undefined;
  }
}
