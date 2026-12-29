import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import texts from '@techstore/i18n';
import { Button, fill, listOf } from '@techstore/ui';
import { UserDetail } from '../models';
import { whenOf } from './rules';

/**
 * Lo que se ve de una cuenta en la ficha: entrada, perfiles con sus sucursales y módulos (FR-019).
 * Lo que se le pone dentro va después de la entrada.
 */
@Component({
  selector: 'erp-user-card',
  imports: [Button],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './user-card.html',
  styleUrl: './user-card.scss',
})
export class UserCard {
  readonly user = input.required<UserDetail>();
  /** Otra acción de la ficha espera al servidor. */
  readonly waiting = input(false);
  readonly editData = output();

  protected readonly texts = texts.users;

  /** Sin `user:view` no llega el usuario: tampoco se dice cuándo entró (FR-034). */
  protected readonly access = computed(() => {
    const { username, lastLoginAt } = this.user();
    if (!username) {
      return null;
    }
    return lastLoginAt
      ? fill(this.texts.panel.lastLogin, { username, date: whenOf(lastLoginAt) })
      : fill(this.texts.panel.neverLoggedIn, { username });
  });

  protected readonly canEdit = computed(() => this.user().allowedActions.includes('EDIT_DATA'));

  protected readonly modules = computed(() => {
    const names = this.user().modules.map((module) => module.name);
    return names.length ? listOf(names) : this.texts.panel.noModules;
  });

  protected where(profile: UserDetail['profiles'][number]): string {
    return profile.allBranches
      ? this.texts.panel.allBranches
      : listOf(profile.branches.map((branch) => branch.name));
  }
}
