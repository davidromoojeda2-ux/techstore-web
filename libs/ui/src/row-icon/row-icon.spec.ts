import { TestBed } from '@angular/core/testing';
import { RowIcon } from '@techstore/ui';

describe('RowIcon', () => {
  it('es un dibujo decorativo: el nombre lo dice la fila', async () => {
    const fixture = TestBed.createComponent(RowIcon);
    fixture.componentRef.setInput('name', 'store');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(host.textContent?.trim()).toBe('');
  });
});
