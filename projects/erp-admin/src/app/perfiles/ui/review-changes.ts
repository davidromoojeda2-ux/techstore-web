import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import texts from '@techstore/i18n';
import { Banner, fill } from '@techstore/ui';
import { viewOf } from '../draft';
import { Catalog, ProfilePreview } from '../models';
import { careOf, limitText, namesOf, usersOf } from './rules';

/** Lo que cambiaría al guardar, según el servidor (FR-011). */
@Component({
  selector: 'erp-review-changes',
  imports: [Banner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './review-changes.html',
  styleUrl: './review-changes.scss',
})
export class ReviewChanges {
  readonly preview = input.required<ProfilePreview>();
  readonly catalog = input.required<Catalog>();

  protected readonly texts = texts.profiles.reviewDialog;
  private readonly limitNames = texts.profiles.editor.limits;

  /** Cada código con su acción y su módulo, en el orden del catálogo. */
  private readonly actions = computed(() =>
    this.catalog().modules.flatMap((module) =>
      module.permissions.map(({ code, label }) => ({
        code,
        label,
        module: fill(this.texts.in, { module: module.name }),
      })),
    ),
  );
  protected readonly sides = computed(() => {
    const listed = (codes: readonly string[]) =>
      this.actions().filter(({ code }) => codes.includes(code));
    return [
      { kind: 'gained', heading: this.texts.gained, actions: listed(this.preview().gained) },
      { kind: 'lost', heading: this.texts.lost, actions: listed(this.preview().lost) },
    ];
  });
  protected readonly limits = computed(() =>
    this.preview().limits.map(({ limit, before, after }) => ({
      limit,
      text: fill(this.texts.limit, {
        limit: this.limitNames[limit],
        after: limitText(limit, after),
      }),
      before: fill(this.texts.before, { before: limitText(limit, before) }),
    })),
  );
  protected readonly menu = computed(() => {
    const views = this.catalog()
      .modules.filter((module) => this.preview().gained.includes(viewOf(module) ?? ''))
      .map((module) => module.code);
    return this.preview().modules.map(({ code, name }) => ({
      code,
      name,
      added: views.includes(code),
    }));
  });
  protected readonly affects = computed(() => {
    const people = this.preview().affectedUsers;
    return people.length === 0
      ? this.texts.nobody
      : fill(this.texts.affects, { users: usersOf(people.length), names: namesOf(people) });
  });
  protected readonly care = computed(() => careOf(this.preview().warnings));
  protected readonly needsCode = computed(() => {
    const people = this.preview().usersNeedingCode;
    return people.length === 0
      ? null
      : fill(people.length === 1 ? this.texts.needsCodeOne : this.texts.needsCode, {
          names: namesOf(people),
        });
  });
}
