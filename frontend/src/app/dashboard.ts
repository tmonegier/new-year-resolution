import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { Meter } from './meter';
import { formatNumber, paceStatus, todayIso } from './pace';
import { LEVEL_LABELS, LEVELS, Resolution } from './resolution';
import { defaultYear, ResolutionDialog } from './resolution-dialog';

@Component({
  selector: 'app-dashboard',
  imports: [MatButton, MatButtonToggleModule, Meter, RouterLink],
  template: `
    <div class="top">
      <h1>{{ selectedYear() }}</h1>
      <button matButton="filled" [disabled]="!resolutions.hasValue()" (click)="add()">
        New resolution
      </button>
    </div>
    @if (years().length > 1) {
      <mat-button-toggle-group
        [value]="selectedYear()"
        (change)="selectedYear.set($event.value)"
        aria-label="Year"
        hideSingleSelectionIndicator
      >
        @for (option of years(); track option) {
          <mat-button-toggle [value]="option">{{ option }}</mat-button-toggle>
        }
      </mat-button-toggle-group>
    }

    @if (resolutions.error()) {
      <p class="error" role="alert">
        Your resolutions didn't load.
        <button matButton (click)="resolutions.reload()">Try again</button>
      </p>
    } @else if (resolutions.hasValue()) {
      <ul>
        @for (resolution of shown(); track resolution.id) {
          <li>
            <a [routerLink]="['/resolutions', resolution.id]">{{ resolution.title }}</a>
            <p class="value">
              {{ format(resolution.progress) }} <span class="muted">{{ resolution.unit }}</span>
            </p>
            <app-meter [resolution]="resolution" />
            <p class="muted">{{ status(resolution) }}</p>
          </li>
        } @empty {
          <li class="empty">
            <p>Nothing here yet. Pick something you can count, such as kilometres or books.</p>
          </li>
        }
      </ul>
    } @else {
      <p class="late muted" role="status">Waking up the server. This can take about 15 seconds.</p>
    }
  `,
  styles: `
    .top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 16px 0 24px;
    }
    h1 {
      font-size: clamp(3.5rem, 14vw, 6rem);
      line-height: 1;
      letter-spacing: -0.04em;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 360px), 1fr));
      gap: 40px 48px;
      margin: 32px 0;
      padding: 0;
      list-style: none;
    }
    li {
      position: relative;
      display: grid;
      gap: 8px;
      padding-top: 16px;
      border-top: 1px solid var(--mat-sys-outline-variant);
    }
    .empty {
      grid-column: 1 / -1;
    }
    a {
      font-size: 1.125rem;
      font-weight: 600;
      text-decoration: none;
      overflow-wrap: anywhere;
    }
    // Makes the whole tile clickable.
    a::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    li:hover a {
      text-decoration: underline;
    }
    .value {
      font-size: 2rem;
      font-weight: 600;
    }
    .value span {
      font-size: 1rem;
      font-weight: 400;
    }
  `,
})
export class Dashboard {
  private readonly dialog = inject(MatDialog);
  /** Year to open on, from the URL's ?year=. */
  readonly openOn = input<string>(undefined, { alias: 'year' });
  protected readonly resolutions = httpResource<Resolution[]>(() => '/api/resolutions');
  protected readonly format = formatNumber;

  private readonly all = computed(() =>
    this.resolutions.hasValue() ? this.resolutions.value() : [],
  );
  protected readonly years = computed(() =>
    [...new Set(this.all().map((r) => r.year))].sort((a, b) => b - a),
  );
  protected readonly selectedYear = linkedSignal<number[], number>({
    source: this.years,
    computation: (years, previous) => {
      const now = new Date();
      const wanted = [
        previous?.source.length ? previous.value : Number(this.openOn()),
        now.getFullYear(),
        years[0],
      ];
      return wanted.find((y) => y !== undefined && years.includes(y)) ?? defaultYear(now);
    },
  });
  protected readonly shown = computed(() =>
    this.all().filter((r) => r.year === this.selectedYear()),
  );

  protected add(): void {
    this.dialog
      .open<ResolutionDialog, null, Resolution>(ResolutionDialog, { width: '560px' })
      .afterClosed()
      .subscribe((created) => {
        if (!created) return;
        this.resolutions.set([...this.all(), created]);
        this.selectedYear.set(created.year);
      });
  }

  /** Reached level, then the pace towards the next one. */
  protected status(r: Resolution): string {
    const next = LEVELS.find(({ key }) => r.progress < r.targets[key]);
    if (!next) return LEVEL_LABELS.GREAT;
    const pace = paceStatus(r.progress, r.targets[next.key], r.unit, r.year, todayIso());
    const toNext = pace === 'Not started' ? `Starts 1 January ${r.year}` : `${next.label}: ${pace}`;
    return r.level === 'NONE' ? toNext : `${LEVEL_LABELS[r.level]}. ${toNext}`;
  }
}
