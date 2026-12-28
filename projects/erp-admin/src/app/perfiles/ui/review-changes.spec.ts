import { TestBed } from '@angular/core/testing';
import { ProfilePreview } from '../models';
import { CATALOG, JEFE } from '../testing/prototipo';
import { ReviewChanges } from './review-changes';

const PREVIEW: ProfilePreview = {
  gained: ['purchasing:view'],
  lost: ['customers:delete'],
  limits: [
    { limit: 'discountPct', before: 15, after: 20 },
    { limit: 'voidAmount', before: 5000, after: 0 },
  ],
  modules: [
    { code: 'purchasing', name: 'Compras' },
    { code: 'sales', name: 'Ventas' },
  ],
  affectedUsers: JEFE.users,
  usersNeedingCode: [],
  warnings: [],
};

describe('ReviewChanges', () => {
  async function render(preview: Partial<ProfilePreview> = {}) {
    const fixture = TestBed.createComponent(ReviewChanges);
    fixture.componentRef.setInput('preview', { ...PREVIEW, ...preview });
    fixture.componentRef.setInput('catalog', CATALOG);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const text = (selector: string) =>
      Array.from(host.querySelectorAll(selector)).map((node) =>
        node.textContent?.replace(/\s+/g, ' ').trim(),
      );
    return { host, text };
  }

  it('CU-19-E13 muestra lo ganado, lo perdido, los límites, el menú y a quiénes afecta', async () => {
    const { host, text } = await render();
    expect(text('.gained li')).toEqual(['Ver en Compras']);
    expect(text('.lost li')).toEqual(['Eliminar en Clientes']);
    expect(text('.limits li')).toEqual([
      'Descuento máximo: 20 % (antes 15 %)',
      'Anulación hasta: No puede (antes S/ 5 000.00)',
    ]);
    expect(text('.menu li')).toEqual(['Inicio', 'Compras (nuevo)', 'Ventas']);
    expect(host.textContent).toContain('Cambia para 2 usuarios: Hugo Salas y Patricia León.');
  });

  it('lo vacío también se dice', async () => {
    const { host, text } = await render({ gained: [], limits: [], affectedUsers: [] });
    expect(text('.gained li')).toEqual(['Nada']);
    expect(host.querySelector('.limits')).toBeNull();
    expect(host.textContent).toContain('Nadie usa este perfil todavía.');
  });

  it('CU-19-E30 repite el cuidado antes de guardar', async () => {
    const { host } = await render({ warnings: ['crear y aprobar órdenes de compra'] });
    const banner = host.querySelector('ts-banner.attention');
    expect(banner?.textContent?.trim()).toBe(
      'Cuidado: la misma persona podrá crear y aprobar órdenes de compra.',
    );
  });

  it('avisa quién necesitará un código del celular (FR-011)', async () => {
    const [hugo] = JEFE.users;
    const one = await render({ usersNeedingCode: [hugo] });
    expect(one.host.querySelector('ts-banner')?.textContent?.trim()).toBe(
      'Hugo Salas necesitará un código del celular para entrar.',
    );
    const two = await render({ usersNeedingCode: JEFE.users });
    expect(two.host.querySelector('ts-banner')?.textContent?.trim()).toBe(
      'Hugo Salas y Patricia León necesitarán un código del celular para entrar.',
    );
  });
});
