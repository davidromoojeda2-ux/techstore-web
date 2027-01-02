import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import texts from '@techstore/i18n';
import { listOf } from '@techstore/ui';
import { MyAccount, MyProfile } from '../models';

/** Un límite que puede usar, ya en palabras. */
export interface LimitRow {
  readonly label: string;
  readonly value: string;
}

/** Los perfiles, los módulos y los límites de la persona: solo se miran (CU-08-E34). */
@Component({
  selector: 'erp-my-access',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './my-access.html',
  styleUrl: './my-access.scss',
})
export class MyAccess {
  readonly account = input.required<MyAccount>();
  readonly modules = input.required<readonly string[]>();
  readonly limits = input.required<readonly LimitRow[]>();

  protected readonly texts = texts.account.access;
  protected readonly moduleNames = computed(() =>
    this.modules().length ? listOf(this.modules()) : this.texts.noModules,
  );

  protected where({ allBranches, branches }: MyProfile): string {
    return allBranches ? this.texts.allBranches : listOf(branches);
  }
}
