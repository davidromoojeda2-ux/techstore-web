import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { Access } from './access';

/**
 * Muestra una acción solo a quien la tiene: `*hasPermission="'product:edit'"` en alguna sucursal,
 * o `*hasPermission="'product:edit'; in: branchId()"` en esa.
 */
@Directive({ selector: '[hasPermission]' })
export class HasPermission {
  private readonly access = inject(Access);
  private readonly template = inject<TemplateRef<unknown>>(TemplateRef);
  private readonly container = inject(ViewContainerRef);

  readonly hasPermission = input.required<string>();
  readonly hasPermissionIn = input<string>();

  constructor() {
    effect(() => {
      const allowed = this.access.can(this.hasPermission(), this.hasPermissionIn());
      if (!allowed) {
        this.container.clear();
      } else if (this.container.length === 0) {
        this.container.createEmbeddedView(this.template);
      }
    });
  }
}
