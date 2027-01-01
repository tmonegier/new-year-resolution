import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormGroupDirective,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { ConfirmDialog } from './confirm-dialog';
import { formatNumber, paceStatus, todayIso } from './pace';
import { ProgressChart } from './progress-chart';
import { errorMessage, LEVELS, Resolution, ResolutionApi } from './resolution';
import { ResolutionDialog } from './resolution-dialog';

@Component({
  selector: 'app-resolution-page',
  imports: [
    DatePipe,
    MatButton,
    MatFormFieldModule,
    MatInput,
    ProgressChart,
    ReactiveFormsModule,
    RouterLink,
  ],
  template: `
    <a class="muted" routerLink="/" [queryParams]="{ year: resolution()?.year }">All resolutions</a>
    @if (resource.error()) {
      <p class="error" role="alert">This resolution doesn't exist or didn't load.</p>
    } @else if (resolution(); as r) {
      <div class="top">
        <div>
          <h1>{{ r.title }}</h1>
          <p class="value">
            {{ format(r.progress) }}
            <span class="muted"
              >{{ r.unit }}{{ r.kind === 'DECREASE' ? ' lost' : '' }} in {{ r.year }}</span
            >
          </p>
        </div>
        <div>
          <button matButton (click)="edit(r)">Edit</button>
          <button matButton (click)="remove(r)">Delete</button>
        </div>
      </div>

      <dl>
        @for (level of levels(); track level.label) {
          <div>
            <dt>{{ level.label }} · {{ level.target }} {{ r.unit }}</dt>
            <dd class="muted">{{ level.status }}</dd>
          </div>
        }
      </dl>

      <app-progress-chart [resolution]="r" />
      <p class="muted caption">Dashed lines show the steady pace that reaches each target.</p>

      <h2>Log progress</h2>
      @if (dates(); as range) {
        <form [formGroup]="form" (ngSubmit)="log(r, formDirective)" #formDirective="ngForm">
          <mat-form-field>
            <mat-label>Date</mat-label>
            <input
              matInput
              type="date"
              formControlName="date"
              [min]="range.min"
              [max]="range.max"
            />
            <mat-error>Pick a date.</mat-error>
          </mat-form-field>
          <mat-form-field>
            <mat-label>{{ r.kind === 'DECREASE' ? 'Current value' : 'Amount to add' }}</mat-label>
            <input matInput type="number" step="any" formControlName="value" />
            <span matTextSuffix>{{ r.unit }}</span>
            <mat-error>Enter a number above 0.</mat-error>
          </mat-form-field>
          <mat-form-field>
            <mat-label>Note (optional)</mat-label>
            <input matInput formControlName="note" maxlength="255" />
          </mat-form-field>
          <button matButton="filled" type="submit" [disabled]="saving()">Log</button>
        </form>
      } @else {
        <p class="muted">You can log progress from 1 January {{ r.year }}.</p>
      }
      @if (failure()) {
        <p class="error" role="alert">{{ failure() }}</p>
      }

      @if (r.entries.length) {
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th class="number">Logged</th>
                <th class="number">Progress</th>
                <th>Note</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              @for (entry of newestFirst(); track entry.id) {
                <tr>
                  <td>{{ entry.date | date: 'd MMM' }}</td>
                  <td class="number">{{ format(entry.value) }} {{ r.unit }}</td>
                  <td class="number">{{ format(entry.progress) }} {{ r.unit }}</td>
                  <td class="note">{{ entry.note }}</td>
                  <td class="number">
                    <button
                      matButton
                      (click)="removeEntry(r, entry.id)"
                      [attr.aria-label]="'Delete entry of ' + (entry.date | date: 'd MMMM')"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    } @else {
      <p class="late muted" role="status">Waking up the server. This can take about 15 seconds.</p>
    }
  `,
  styles: `
    .top {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 16px;
      margin: 16px 0 24px;
    }
    h1 {
      font-size: 1.5rem;
      overflow-wrap: anywhere;
    }
    .value {
      font-size: 3.5rem;
      font-weight: 600;
      letter-spacing: -0.02em;
    }
    .value span {
      font-size: 1.125rem;
      font-weight: 400;
      letter-spacing: 0;
    }
    dl {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
      gap: 16px;
      margin: 0 0 24px;
    }
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0;
    }
    .caption {
      font-size: 0.875rem;
    }
    h2 {
      margin: 40px 0 16px;
      font-size: 1.25rem;
    }
    form {
      display: grid;
      grid-template-columns: 1fr 1fr 2fr auto;
      gap: 12px;
      align-items: start;
    }
    form button {
      height: 56px;
    }
    @media (max-width: 720px) {
      form {
        grid-template-columns: 1fr;
      }
    }
    .scroll {
      margin-top: 24px;
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 6px 12px 6px 0;
      text-align: left;
      white-space: nowrap;
      border-bottom: 1px solid var(--mat-sys-outline-variant);
    }
    .number {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .note {
      width: 100%;
      padding-left: 12px;
      white-space: normal;
      overflow-wrap: anywhere;
    }
  `,
})
export class ResolutionPage {
  private readonly api = inject(ResolutionApi);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  readonly id = input.required<string>();
  protected readonly resource = httpResource<Resolution>(() => `/api/resolutions/${this.id()}`);
  protected readonly resolution = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  protected readonly format = formatNumber;
  protected readonly saving = signal(false);
  protected readonly failure = signal('');

  protected readonly levels = computed(() => {
    const r = this.resolution();
    if (!r) return [];
    return LEVELS.map(({ key, label }) => ({
      label,
      target: formatNumber(r.targets[key]),
      status: paceStatus(r.progress, r.targets[key], r.unit, r.year, todayIso()),
    }));
  });
  protected readonly newestFirst = computed(() =>
    [...(this.resolution()?.entries ?? [])].reverse(),
  );

  /** Dates that can be logged, or null while the year hasn't started. */
  protected readonly dates = computed(() => {
    const year = this.resolution()?.year;
    const today = todayIso();
    if (!year || today < `${year}-01-01`) return null;
    const lastDay = `${year}-12-31`;
    return { min: `${year}-01-01`, max: today < lastDay ? today : lastDay };
  });

  protected readonly form = new FormGroup({
    date: new FormControl(todayIso(), { nonNullable: true, validators: Validators.required }),
    value: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    note: new FormControl('', { nonNullable: true }),
  });

  protected async log(r: Resolution, directive: FormGroupDirective): Promise<void> {
    if (this.form.invalid || this.saving()) return;
    const { date, value, note } = this.form.getRawValue();
    this.saving.set(true);
    const saved = await this.apply(() => this.api.addEntry(r.id, { date, value: value!, note }));
    this.saving.set(false);
    // Keeps the date, so several entries can be logged for one day.
    if (saved) directive.resetForm({ date });
  }

  protected removeEntry(r: Resolution, entryId: number): Promise<boolean> {
    return this.apply(() => this.api.deleteEntry(r.id, entryId));
  }

  protected edit(r: Resolution): void {
    this.dialog
      .open<ResolutionDialog, Resolution, Resolution>(ResolutionDialog, { data: r, width: '560px' })
      .afterClosed()
      .subscribe((updated) => updated && this.resource.set(updated));
  }

  protected remove(r: Resolution): void {
    this.dialog
      .open<ConfirmDialog, string, boolean>(ConfirmDialog, { data: r.title })
      .afterClosed()
      .subscribe(async (confirmed) => {
        if (!confirmed) return;
        try {
          await this.api.delete(r.id);
          await this.router.navigateByUrl('/');
        } catch (error) {
          this.failure.set(errorMessage(error));
        }
      });
  }

  private async apply(change: () => Promise<Resolution>): Promise<boolean> {
    this.failure.set('');
    try {
      this.resource.set(await change());
      return true;
    } catch (error) {
      this.failure.set(errorMessage(error));
      return false;
    }
  }
}
