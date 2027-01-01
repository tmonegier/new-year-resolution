import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Dashboard } from './dashboard';

describe('Dashboard', () => {
  async function headingFor(years: number[], openOn?: number) {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Dashboard);
    if (openOn) fixture.componentRef.setInput('year', String(openOn));
    fixture.detectChanges();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/resolutions')
      .flush(
        years.map((year, id) => ({
          id,
          year,
          title: 'Run',
          unit: 'km',
          kind: 'TOTAL',
          startValue: null,
          targets: { ok: 1, good: 2, great: 3 },
          progress: 0,
          level: 'NONE',
          entries: [],
        })),
      );
    await fixture.whenStable();
    return fixture.nativeElement.querySelector('h1').textContent;
  }

  const current = new Date().getFullYear();

  it('opens on the current year, even when next year is planned', async () => {
    expect(await headingFor([current + 1, current])).toBe(String(current));
  });

  it('opens on the planned year when there is nothing else', async () => {
    expect(await headingFor([current + 1])).toBe(String(current + 1));
  });

  it('opens on the year from the URL', async () => {
    expect(await headingFor([current, current - 1], current - 1)).toBe(String(current - 1));
  });

  it("can't add a resolution until the list has loaded", async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(Dashboard);
    fixture.detectChanges();
    const add: HTMLButtonElement = fixture.nativeElement.querySelector('.top button');
    expect(add.disabled).toBe(true);
    TestBed.inject(HttpTestingController).expectOne('/api/resolutions').flush([]);
    await fixture.whenStable();
    expect(add.disabled).toBe(false);
  });
});
