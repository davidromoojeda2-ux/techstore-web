import { TestBed } from '@angular/core/testing';
import { ReasonForm } from './reason-form';

describe('ReasonForm', () => {
  async function render() {
    const fixture = TestBed.createComponent(ReasonForm);
    fixture.componentRef.setInput('example', 'Por ejemplo, ya no se usa');
    fixture.componentRef.setInput('submitLabel', 'Desactivar perfil');
    fixture.componentRef.setInput('busyLabel', 'Desactivando');
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    document.body.append(host);
    const reasons: string[] = [];
    fixture.componentInstance.submitted.subscribe((reason) => reasons.push(reason));
    return {
      fixture,
      host,
      reasons,
      field: host.querySelector('textarea') as HTMLTextAreaElement,
      submit: host.querySelector('button[type=submit]') as HTMLButtonElement,
      write: async (text: string) => {
        const field = host.querySelector('textarea') as HTMLTextAreaElement;
        field.value = text;
        field.dispatchEvent(new Event('input'));
        await fixture.whenStable();
      },
    };
  }

  it('CU-19-E14 sin motivo el botón está apagado; al tocarlo señala el campo y no guarda', async () => {
    const { fixture, host, reasons, field, submit } = await render();
    expect(submit.getAttribute('aria-disabled')).toBe('true');
    expect(host.textContent).not.toContain('Escribe el motivo.');
    submit.click();
    await fixture.whenStable();
    expect(host.textContent).toContain('Escribe el motivo.');
    expect(document.activeElement).toBe(field);
    expect(reasons).toEqual([]);
  });

  it('CU-19-E14 con el motivo se guarda, sin espacios de más', async () => {
    const { reasons, submit, write } = await render();
    await write('   ');
    expect(submit.getAttribute('aria-disabled')).toBe('true');
    await write('  Ya no se usa ');
    expect(submit.hasAttribute('aria-disabled')).toBe(false);
    submit.click();
    expect(reasons).toEqual(['Ya no se usa']);
  });
});
