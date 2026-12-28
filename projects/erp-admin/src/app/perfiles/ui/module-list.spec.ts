import { TestBed } from '@angular/core/testing';
import { ProfileDraft } from '../draft';
import { CATALOG, JEFE } from '../testing/prototipo';
import { ModuleList } from './module-list';

describe('ModuleList', () => {
  async function render(catalog = CATALOG) {
    const draft = new ProfileDraft(JEFE, catalog);
    const fixture = TestBed.createComponent(ModuleList);
    fixture.componentRef.setInput('draft', draft);
    fixture.componentRef.setInput('selected', 'sales');
    await fixture.whenStable();
    const button = (name: string) =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).find((b) =>
        b.textContent?.includes(name),
      ) as HTMLButtonElement;
    const all = () =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).map((b) =>
        Array.from(b.children).map((part) => part.textContent?.trim()),
      );
    return { fixture, draft, button, all };
  }

  it('cada módulo dice su nivel y cuál está abierto', async () => {
    const { all, button } = await render();
    expect(all()).toHaveLength(CATALOG.modules.length);
    expect(all()[0]).toEqual(['Catálogo', 'Sin acceso']);
    expect(all()[3]).toEqual(['Ventas', 'A medida']);
    expect(all()[9]).toEqual(['Reportes', 'Solo ver']);
    expect(button('Ventas').getAttribute('aria-current')).toBe('true');
    expect(button('Catálogo').hasAttribute('aria-current')).toBe(false);
  });

  it('RF-LIC-01-E14 lo que la tienda no contrató no aparece', async () => {
    const { all } = await render({
      ...CATALOG,
      modules: CATALOG.modules.filter((module) => module.code !== 'purchasing'),
    });
    expect(all().map(([name]) => name)).not.toContain('Compras');
  });

  it('señala los módulos con cambios y avisa cuál se elige', async () => {
    const { fixture, draft, button } = await render();
    const chosen: string[] = [];
    fixture.componentInstance.choose.subscribe((code) => chosen.push(code));
    draft.setLevel(CATALOG.modules[2], 'view');
    await fixture.whenStable();
    expect(button('Compras').classList.contains('changed')).toBe(true);
    expect(button('Compras').textContent).toContain('Solo ver');
    expect(button('Cajas').classList.contains('changed')).toBe(false);
    button('Compras').click();
    expect(chosen).toEqual(['purchasing']);
  });
});
