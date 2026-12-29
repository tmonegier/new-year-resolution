import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { defaultYear, ResolutionDialog } from './resolution-dialog';

describe('ResolutionDialog', () => {
  const close = vi.fn();

  async function open() {
    close.mockClear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MatDialogRef, useValue: { close } },
      ],
    });
    const fixture = TestBed.createComponent(ResolutionDialog);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return {
      http: TestBed.inject(HttpTestingController),
      text: () => element.textContent,
      async fill(values: Record<string, string>) {
        for (const [name, value] of Object.entries(values)) {
          const field = element.querySelector<HTMLInputElement>(`[formcontrolname="${name}"]`);
          const input = field ?? targetInput(element, name);
          input.value = value;
          input.dispatchEvent(new Event('input'));
        }
        await fixture.whenStable();
      },
      async submit() {
        element.querySelector('form')!.dispatchEvent(new Event('submit'));
        await fixture.whenStable();
      },
    };
  }

  const targetInput = (element: HTMLElement, name: string) =>
    element.querySelectorAll<HTMLInputElement>('.targets input')[
      ['ok', 'good', 'great'].indexOf(name)
    ];

  it('sends the three targets', async () => {
    const dialog = await open();
    await dialog.fill({
      title: 'Run',
      unit: 'km',
      year: '2027',
      ok: '500',
      good: '750',
      great: '1000',
    });
    await dialog.submit();
    const request = dialog.http.expectOne('/api/resolutions');
    expect(request.request.body).toEqual({
      title: 'Run',
      unit: 'km',
      kind: 'TOTAL',
      startValue: null,
      year: 2027,
      targets: { ok: 500, good: 750, great: 1000 },
    });
    request.flush({ id: 1 });
    await vi.waitFor(() => expect(close).toHaveBeenCalledWith({ id: 1 }));
  });

  it('refuses targets that do not increase', async () => {
    const dialog = await open();
    await dialog.fill({ title: 'Run', unit: 'km', ok: '500', good: '400', great: '1000' });
    await dialog.submit();
    dialog.http.expectNone('/api/resolutions');
    expect(dialog.text()).toContain('Each target must be higher than the one before it.');
  });

  it('suggests next year in December', () => {
    expect(defaultYear(new Date(2026, 11, 29))).toBe(2027);
    expect(defaultYear(new Date(2027, 0, 1))).toBe(2027);
  });
});
