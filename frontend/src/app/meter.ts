import { Component, computed, input } from '@angular/core';
import { formatNumber } from './pace';
import { LEVELS, Resolution } from './resolution';

/** Progress bar scaled to the Great target, with a tick at each level. */
@Component({
  selector: 'app-meter',
  template: `
    <div class="track">
      <div class="fill" [style.width.%]="percent(resolution().progress)"></div>
      @for (tick of ticks(); track tick.label) {
        <span class="tick" [style.left.%]="tick.at"></span>
      }
    </div>
    <div class="labels muted">
      @for (tick of ticks(); track tick.label) {
        <span [style.flex-grow]="tick.share">{{ tick.label }} {{ tick.value }}</span>
      }
    </div>
  `,
  styles: `
    .track {
      position: relative;
      height: 10px;
      border-radius: 4px;
      background: var(--track);
      overflow: hidden;
    }
    .fill {
      height: 100%;
      background: var(--progress);
      border-radius: 0 4px 4px 0;
    }
    .tick {
      position: absolute;
      top: 0;
      width: 2px;
      height: 100%;
      margin-left: -2px;
      background: var(--mat-sys-surface);
    }
    .labels {
      display: flex;
      gap: 8px;
      margin-top: 6px;
      font-size: 0.8125rem;
    }
    // Each label ends at its tick, or gets the room it needs when the level is small.
    .labels span {
      flex-basis: 0;
      min-width: max-content;
      text-align: right;
    }
  `,
})
export class Meter {
  readonly resolution = input.required<Resolution>();

  protected readonly ticks = computed(() =>
    LEVELS.map(({ key, label }, index) => {
      const { targets } = this.resolution();
      const at = this.percent(targets[key]);
      const from = index ? this.percent(targets[LEVELS[index - 1].key]) : 0;
      return { label, value: formatNumber(targets[key]), at, share: at - from };
    }),
  );

  protected percent(value: number): number {
    return Math.min(100, Math.max(0, (value / this.resolution().targets.great) * 100));
  }
}
