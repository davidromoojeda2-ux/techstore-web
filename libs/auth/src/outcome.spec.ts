import { HttpErrorResponse } from '@angular/common/http';
import { rejectionOf } from '@techstore/auth';

describe('rejectionOf', () => {
  function problem(status: number, body: object) {
    return new HttpErrorResponse({ status, error: body });
  }

  it('un nombre ocupado se corrige en su campo', () => {
    const rejection = rejectionOf(problem(409, { code: 'USERNAME_TAKEN', traceId: 't' }), {
      USERNAME_TAKEN: 'username',
    });
    expect(rejection.fields).toEqual({ username: 'USERNAME_TAKEN' });
    expect(rejection.code).toBeUndefined();
  });

  it('un conflicto de versión dice quién y cuándo', () => {
    const rejection = rejectionOf(
      problem(409, {
        code: 'USER_VERSION_CONFLICT',
        traceId: 't',
        changedBy: 'Ana Torres',
        changedAt: '2026-12-22T15:04:00Z',
      }),
    );
    expect(rejection).toMatchObject({
      fields: {},
      code: 'USER_VERSION_CONFLICT',
      changedBy: 'Ana Torres',
    });
  });
});
