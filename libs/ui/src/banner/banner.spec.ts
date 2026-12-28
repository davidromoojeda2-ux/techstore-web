import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Banner, BannerTone } from '@techstore/ui';

@Component({
  imports: [Banner],
  template: `<ts-banner [tone]="tone()">
    Hugo Salas necesitará un código del celular para entrar.
    <button bannerAction>Entendido</button>
  </ts-banner>`,
})
class Host {
  readonly tone = input<BannerTone>('info');
}

describe('Banner', () => {
  async function render(tone: BannerTone) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentRef.setInput('tone', tone);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector('ts-banner') as HTMLElement;
  }

  it.each([
    ['info', 'status'],
    ['attention', 'status'],
    ['failure', 'alert'],
  ] as const)('%s se lee como %s', async (tone, role) => {
    const banner = await render(tone);
    expect(banner.getAttribute('role')).toBe(role);
    expect(banner.classList.contains(tone)).toBe(true);
  });

  it('la acción queda fuera de la frase', async () => {
    const banner = await render('info');
    expect(banner.querySelector('p')?.textContent?.trim()).toBe(
      'Hugo Salas necesitará un código del celular para entrar.',
    );
    expect(banner.querySelector(':scope > button')?.textContent).toBe('Entendido');
  });
});
