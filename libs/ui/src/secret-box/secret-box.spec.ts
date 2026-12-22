import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { SecretBox } from '@techstore/ui';
import { vi } from 'vitest';

@Component({
  imports: [SecretBox],
  template: `<ts-secret-box
    value="cable-mesa-lima-sol-74"
    copyLabel="Copiar"
    copiedLabel="Copiada"
    copyFailedLabel="No se pudo copiar: léela en voz alta."
  />`,
})
class Host {}

describe('SecretBox', () => {
  afterEach(() => vi.unstubAllGlobals());

  async function copy(writeText: () => Promise<void>) {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn(writeText) } });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    host.querySelector('button')?.click();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return host;
  }

  it('copia el secreto y avisa', async () => {
    const host = await copy(() => Promise.resolve());
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('cable-mesa-lima-sol-74');
    expect(host.querySelector('[role="status"]')?.textContent).toBe('Copiada');
  });

  it('si el navegador no deja copiar, lo dice', async () => {
    const host = await copy(() => Promise.reject(new Error('sin permiso')));
    expect(host.querySelector('[role="status"]')?.textContent).toContain('No se pudo copiar');
  });
});
