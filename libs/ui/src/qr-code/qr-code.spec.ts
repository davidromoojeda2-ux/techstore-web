import { TestBed } from '@angular/core/testing';
import { QrCode } from '@techstore/ui';
import jsQR from 'jsqr';

/** Pinta los cuadros del dibujo y los lee como lo haría una cámara. */
function read(host: HTMLElement): string | undefined {
  const size = Number(host.querySelector('svg')?.getAttribute('viewBox')?.split(' ')[2]);
  const scale = 4;
  const margin = 4;
  const side = (size + margin * 2) * scale;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  const path = host.querySelector('path')?.getAttribute('d') ?? '';
  for (const [, x, y, width] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\3z/g)) {
    for (let row = 0; row < scale; row++) {
      for (let column = 0; column < Number(width) * scale; column++) {
        const left = (Number(x) + margin) * scale + column;
        const top = (Number(y) + margin) * scale + row;
        pixels.fill(0, (top * side + left) * 4, (top * side + left) * 4 + 3);
      }
    }
  }
  return jsQR(pixels, side, side)?.data;
}

describe('QrCode', () => {
  async function render(value: string) {
    const fixture = TestBed.createComponent(QrCode);
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput('label', 'Cuadro QR con el mismo código');
    await fixture.whenStable();
    return { fixture, host: fixture.nativeElement as HTMLElement };
  }

  it('CU-08-E1 una cámara lee en el cuadro el mismo código', async () => {
    const { fixture, host } = await render('TECHSTORE:EQUIPO:K7M492QX');
    expect(read(host)).toBe('TECHSTORE:EQUIPO:K7M492QX');
    fixture.componentRef.setInput('value', 'TECHSTORE:EQUIPO:P3RT7WY9');
    await fixture.whenStable();
    expect(read(host)).toBe('TECHSTORE:EQUIPO:P3RT7WY9');
  });

  it('dice qué es a quien no lo ve', async () => {
    const { host } = await render('TECHSTORE:EQUIPO:K7M492QX');
    const drawing = host.querySelector('[role="img"]');
    expect(drawing?.getAttribute('aria-label')).toBe('Cuadro QR con el mismo código');
  });
});
