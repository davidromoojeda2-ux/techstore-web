import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { ProfileDraft } from '../draft';

/** Los módulos de la tienda con el nivel que tiene el perfil en cada uno; se edita uno por vez. */
@Component({
  selector: 'erp-module-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './module-list.html',
  styleUrl: './module-list.scss',
})
export class ModuleList {
  readonly draft = input.required<ProfileDraft>();
  /** El código del módulo abierto. */
  readonly selected = input.required<string>();
  readonly choose = output<string>();

  protected readonly texts = texts.profiles.editor;
}
