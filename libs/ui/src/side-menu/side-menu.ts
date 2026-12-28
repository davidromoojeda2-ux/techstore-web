import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { BrandMark } from '../brand-mark/brand-mark';
import { Icon, IconName } from '../icon/icon';

export interface MenuItem {
  readonly icon: IconName;
  readonly label: string;
  readonly link: string;
  /** Los que comparten grupo van seguidos, separados de los anteriores. */
  readonly group?: string;
}

/**
 * Riel de módulos. Muestra lo que recibe: quien lo usa pasa solo lo permitido (RN-23).
 * El nombre de cada dibujo sale al pasar el mouse o con el teclado, y Escape lo oculta.
 */
@Component({
  selector: 'ts-side-menu',
  imports: [BrandMark, Icon, NgTemplateOutlet, RouterLink, RouterLinkActive],
  templateUrl: './side-menu.html',
  styleUrls: ['./side-menu.scss', './narrow.scss'],
  host: { '(document:keydown.escape)': 'namesHidden.set(true)' },
})
export class SideMenu {
  readonly brand = input.required<string>();
  readonly label = input.required<string>();
  readonly items = input.required<readonly MenuItem[]>();
  readonly account = input<MenuItem>();

  protected readonly groups = computed(() => {
    const groups: { readonly name?: string; readonly items: MenuItem[] }[] = [];
    for (const item of this.items()) {
      const last = groups.at(-1);
      if (last && last.name === item.group) {
        last.items.push(item);
      } else {
        groups.push({ name: item.group, items: [item] });
      }
    }
    return groups;
  });
  protected readonly namesHidden = signal(false);
}
