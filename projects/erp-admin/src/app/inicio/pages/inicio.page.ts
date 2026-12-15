import { Component, inject } from '@angular/core';
import { Session } from '@techstore/auth';
import texts from '@techstore/i18n';
import { Button, ErrorState, Loading } from '@techstore/ui';
import { InicioStore } from '../data/inicio.store';
import { BranchList } from '../ui/branch-list';

@Component({
  selector: 'erp-inicio-page',
  imports: [BranchList, Button, ErrorState, Loading],
  providers: [InicioStore],
  templateUrl: './inicio.page.html',
  styleUrl: './inicio.page.scss',
})
export class InicioPage {
  protected readonly store = inject(InicioStore);
  protected readonly session = inject(Session);
  protected readonly texts = texts;

  constructor() {
    this.store.load();
  }
}
