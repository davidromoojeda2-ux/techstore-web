import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { Banner, Button } from '@techstore/ui';

/** Lo que hay que saber del perfil antes de seguir, encima de sus módulos o de la lista. */
@Component({
  selector: 'erp-profile-notices',
  imports: [Banner, Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `@if (readOnly()) {
      <ts-banner>{{ readOnlyText }}</ts-banner>
    }
    @if (outdated(); as text) {
      <ts-banner tone="failure">
        {{ text }}
        <button ts-button variant="secondary" bannerAction (click)="reload.emit()">
          {{ loadTheirs }}
        </button>
      </ts-banner>
    }
    @for (text of care(); track text) {
      <ts-banner tone="attention">{{ text }}</ts-banner>
    }
    @if (problem(); as text) {
      <ts-banner tone="failure">{{ text }}</ts-banner>
    }`,
  styleUrl: './profile-notices.scss',
})
export class ProfileNotices {
  readonly readOnly = input(false);
  /** Quién lo cambió antes y a qué hora (CU-19-E31). */
  readonly outdated = input<string | null>(null);
  /** Los permisos que no conviene juntar (CU-19-E30). */
  readonly care = input<readonly string[]>([]);
  readonly problem = input<string | null>(null);
  readonly reload = output();

  protected readonly readOnlyText = texts.profiles.editor.readOnly;
  protected readonly loadTheirs = texts.failures.loadTheirs;
}
