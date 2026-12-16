import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TimeRuler } from '@techstore/ui';

@Component({
  imports: [TimeRuler],
  template: `
    <ts-time-ruler [total]="30" [elapsed]="elapsed()" [step]="5" startLabel="0" endLabel="30" />
  `,
})
class Host {
  readonly elapsed = signal(12);
}

describe('TimeRuler', () => {
  async function render(elapsed: number) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.elapsed.set(elapsed);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('ts-time-ruler') as HTMLElement;
  }

  it('tiene una marca por unidad y una larga cada cierto tramo', async () => {
    const ruler = await render(12);
    expect(ruler.querySelectorAll('.tick')).toHaveLength(31);
    expect(ruler.querySelectorAll('.tick.long')).toHaveLength(7);
  });

  it('llena lo que ya pasó', async () => {
    const ruler = await render(12);
    expect(ruler.querySelector('.fill')?.getAttribute('width')).toBe('40%');
    expect(ruler.classList).not.toContain('over');
  });

  it('avisa cuando se acabó el tiempo y no se pasa de largo', async () => {
    const ruler = await render(45);
    expect(ruler.querySelector('.fill')?.getAttribute('width')).toBe('100%');
    expect(ruler.classList).toContain('over');
  });

  it('se leen los extremos, no las marcas', async () => {
    const ruler = await render(12);
    expect(ruler.querySelector('[aria-hidden=true] .tick')).not.toBeNull();
    expect([...ruler.querySelectorAll('.ends span')].map((s) => s.textContent)).toEqual([
      '0',
      '30',
    ]);
  });
});
