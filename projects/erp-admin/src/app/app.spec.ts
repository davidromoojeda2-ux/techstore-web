import { TestBed } from '@angular/core/testing';
import texts from '@techstore/i18n';
import { App } from './app';

describe('App', () => {
  it('muestra el nombre del sistema desde el archivo de textos', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    expect(texts.app.name).toBe('TechStore');
    expect(page.querySelector('h1')?.textContent).toBe(texts.app.name);
  });
});
