import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatRadioModule } from '@angular/material/radio';
import { errorMessage, Kind, LEVELS, Resolution, ResolutionApi } from './resolution';

function targetsIncrease(group: AbstractControl): ValidationErrors | null {
  const { ok, good, great } = group.value;
  if (ok == null || good == null || great == null) return null;
  return ok < good && good < great ? null : { order: true };
}

function startAboveGreatTarget(form: AbstractControl): ValidationErrors | null {
  // Raw, because form.value leaves out the type once it is locked.
  const { kind, startValue, targets } = (form as FormGroup).getRawValue();
  if (kind !== 'DECREASE' || targets.great == null) return null;
  return startValue != null && startValue >= targets.great ? null : { start: true };
}

const amount = () =>
  new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]);

/** Modal to add a resolution, or to edit the one passed as dialog data. */
@Component({
  selector: 'app-resolution-dialog',
  imports: [
    MatButton,
    MatDialogModule,
    MatFormFieldModule,
    MatInput,
    MatRadioModule,
    ReactiveFormsModule,
  ],
  template: `
    <h2 mat-dialog-title>{{ existing ? 'Edit resolution' : 'New resolution' }}</h2>
    <form [formGroup]="form" (ngSubmit)="save()">
      <mat-dialog-content>
        <mat-form-field class="wide">
          <mat-label>What will you do?</mat-label>
          <input matInput formControlName="title" maxlength="120" placeholder="Run" />
          <mat-error>Give your resolution a name.</mat-error>
        </mat-form-field>

        <mat-radio-group class="wide" formControlName="kind" aria-label="How progress is counted">
          <mat-radio-button value="TOTAL">Adds up, like km run or books read</mat-radio-button>
          <mat-radio-button value="DECREASE">Goes down, like body weight</mat-radio-button>
        </mat-radio-group>

        <mat-form-field>
          <mat-label>Unit</mat-label>
          <input matInput formControlName="unit" maxlength="20" placeholder="km" />
          <mat-error>Add a unit.</mat-error>
        </mat-form-field>
        <mat-form-field>
          <mat-label>Year</mat-label>
          <input matInput type="number" formControlName="year" />
          <mat-error>Enter a year from 2000 to 2100.</mat-error>
        </mat-form-field>
        @if (form.controls.kind.value === 'DECREASE') {
          <mat-form-field>
            <mat-label>Starting at</mat-label>
            <input matInput type="number" step="any" formControlName="startValue" />
            <span matTextSuffix>{{ form.controls.unit.value }}</span>
          </mat-form-field>
        }

        <div class="wide" formGroupName="targets">
          <p id="targets-label">
            {{
              form.controls.kind.value === 'DECREASE'
                ? 'How much do you want to lose by the end of the year?'
                : 'How much do you want to reach by the end of the year?'
            }}
          </p>
          <div class="targets" role="group" aria-labelledby="targets-label">
            @for (level of levels; track level.key) {
              <mat-form-field>
                <mat-label>{{ level.label }}</mat-label>
                <input matInput type="number" step="any" [formControlName]="level.key" />
                <span matTextSuffix>{{ form.controls.unit.value }}</span>
                <mat-error>Enter a number above 0.</mat-error>
              </mat-form-field>
            }
          </div>
        </div>

        @if (form.controls.targets.hasError('order')) {
          <p class="wide error" role="alert">Each target must be higher than the one before it.</p>
        }
        @if (form.hasError('start') && (form.controls.startValue.touched || submitted())) {
          <p class="wide error" role="alert">
            Enter a starting value that is at least your Great target.
          </p>
        }
        @if (failure()) {
          <p class="wide error" role="alert">{{ failure() }}</p>
        }
      </mat-dialog-content>
      <mat-dialog-actions align="end">
        <button matButton type="button" mat-dialog-close>Cancel</button>
        <button matButton="filled" type="submit" [disabled]="saving()">
          {{ existing ? 'Save changes' : 'Add resolution' }}
        </button>
      </mat-dialog-actions>
    </form>
  `,
  styles: `
    mat-dialog-content {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 16px;
    }
    // Keeps the first field's floating label from being clipped by the scroll area.
    mat-dialog-content > :first-child {
      margin-top: 8px;
    }
    .wide {
      grid-column: 1 / -1;
    }
    mat-radio-group {
      display: grid;
      margin-bottom: 12px;
    }
    .targets {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      margin-top: 12px;
    }
    @media (max-width: 480px) {
      .targets {
        grid-template-columns: 1fr;
        gap: 4px;
      }
    }
  `,
})
export class ResolutionDialog {
  private readonly api = inject(ResolutionApi);
  private readonly dialog = inject<MatDialogRef<ResolutionDialog, Resolution>>(MatDialogRef);
  protected readonly existing = inject<Resolution | null>(MAT_DIALOG_DATA, { optional: true });
  protected readonly levels = LEVELS;
  protected readonly saving = signal(false);
  protected readonly submitted = signal(false);
  protected readonly failure = signal('');

  protected readonly form = new FormGroup(
    {
      title: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/\S/)],
      }),
      kind: new FormControl<Kind>('TOTAL', { nonNullable: true }),
      unit: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.pattern(/\S/)],
      }),
      year: new FormControl(defaultYear(new Date()), {
        nonNullable: true,
        validators: [Validators.required, Validators.min(2000), Validators.max(2100)],
      }),
      startValue: new FormControl<number | null>(null),
      targets: new FormGroup({ ok: amount(), good: amount(), great: amount() }, targetsIncrease),
    },
    startAboveGreatTarget,
  );

  constructor() {
    if (this.existing) {
      this.form.patchValue(this.existing);
      if (this.existing.entries.length) {
        this.form.controls.kind.disable();
        this.form.controls.year.disable();
      }
    }
  }

  protected async save(): Promise<void> {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;
    const value = this.form.getRawValue();

    this.saving.set(true);
    this.failure.set('');
    try {
      const targets = value.targets as Resolution['targets'];
      this.dialog.close(await this.api.save({ ...value, targets }, this.existing?.id));
    } catch (error) {
      this.failure.set(errorMessage(error));
      this.saving.set(false);
    }
  }
}

/** In December, people plan the year ahead. */
export function defaultYear(now: Date): number {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear();
}
