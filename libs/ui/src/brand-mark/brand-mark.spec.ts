import { TestBed } from '@angular/core/testing';
import { BrandMark } from '@techstore/ui';

describe('BrandMark', () => {
  it('es un dibujo decorativo: el lector de pantalla no lo anuncia', () => {
    const fixture = TestBed.createComponent(BrandMark);
    fixture.detectChanges();
    const svg = (fixture.nativeElement as HTMLElement).querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
  });

  it('dibuja el celular con su canto, la pantalla y sus dos detalles', () => {
    const fixture = TestBed.createComponent(BrandMark);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('.canto, .frente, .pantalla')).toHaveLength(3);
    expect(el.querySelectorAll('.detalle')).toHaveLength(2);
  });
});
