import {
  Component,
  computed,
  effect,
  ElementRef,
  input,
  OnDestroy,
  viewChild,
} from '@angular/core';
import {
  Chart,
  Filler,
  LinearScale,
  LineController,
  LineElement,
  Plugin,
  PointElement,
  Tooltip,
} from 'chart.js';
import { dayOfYear, daysInYear, formatNumber } from './pace';
import { LEVELS, Resolution } from './resolution';

Chart.register(Filler, LinearScale, LineController, LineElement, PointElement, Tooltip);

const INK = '#191919';
const INK_SOFT = '#666666';
const GRID = '#e6e6e6';
const LABEL_HEIGHT = 16;

/** Progress over the year, against the steady pace that leads to each target. */
@Component({
  selector: 'app-progress-chart',
  template: `<canvas #canvas role="img" [attr.aria-label]="summary()"></canvas>`,
  styles: `
    :host {
      display: block;
      position: relative;
      height: clamp(280px, 50vh, 420px);
    }
  `,
})
export class ProgressChart implements OnDestroy {
  readonly resolution = input.required<Resolution>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private chart?: Chart;

  protected readonly summary = computed(() => {
    const { title, progress, unit, year, targets } = this.resolution();
    const levels = LEVELS.map(({ key, label }) => `${label} ${formatNumber(targets[key])}`);
    return `${title} in ${year}: ${formatNumber(progress)} ${unit} so far. Targets: ${levels.join(', ')}.`;
  });

  constructor() {
    effect(() => {
      const resolution = this.resolution();
      const canvas = this.canvas().nativeElement;
      this.chart?.destroy();
      this.chart = createChart(canvas, resolution);
    });
  }

  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}

/** One point per day with an entry, starting from zero at the start of the year. */
export function progressPoints({ entries }: Resolution): { x: number; y: number }[] {
  const byDay = new Map<number, number>([[0, 0]]);
  for (const entry of entries) byDay.set(dayOfYear(entry.date), entry.progress);
  return [...byDay].map(([x, y]) => ({ x, y }));
}

function createChart(canvas: HTMLCanvasElement, resolution: Resolution): Chart {
  const { year, unit, targets } = resolution;
  const points = progressPoints(resolution);
  const days = daysInYear(year);
  const values = points.map((p) => p.y);
  const monthStarts = Array.from(
    { length: 12 },
    (_, month) => (Date.UTC(year, month, 1) - Date.UTC(year, 0, 1)) / 86_400_000,
  );
  const dateLabel = (day: number, options: Intl.DateTimeFormatOptions) =>
    new Date(Date.UTC(year, 0, day)).toLocaleDateString('en', { ...options, timeZone: 'UTC' });
  const color = getComputedStyle(canvas).getPropertyValue('--progress').trim();
  const font = { family: getComputedStyle(canvas).fontFamily, size: 12 };

  return new Chart(canvas, {
    type: 'line',
    data: {
      datasets: [
        {
          data: points,
          borderColor: color,
          borderWidth: 2,
          borderJoinStyle: 'round',
          backgroundColor: color + '1a',
          fill: 'origin',
          pointBackgroundColor: color,
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          // Only the latest point is always marked.
          pointRadius: (c) => (c.dataIndex === points.length - 1 && points.length > 1 ? 6 : 0),
          pointHoverRadius: 6,
        },
      ],
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      layout: { padding: { top: 12, right: 84 } },
      interaction: { mode: 'nearest', axis: 'x', intersect: false },
      scales: {
        x: {
          type: 'linear',
          min: 0,
          max: days,
          grid: { display: false },
          border: { color: GRID },
          afterBuildTicks: (axis) => (axis.ticks = monthStarts.map((value) => ({ value }))),
          ticks: {
            color: INK_SOFT,
            font,
            maxRotation: 0,
            autoSkip: true,
            callback: (value) => dateLabel(Number(value) + 1, { month: 'short' }),
          },
        },
        y: {
          min: Math.min(0, ...values),
          max: Math.max(targets.great, ...values),
          border: { display: false },
          grid: { color: GRID },
          ticks: { color: INK_SOFT, font, maxTicksLimit: 6, callback: (v) => formatNumber(+v) },
          title: { display: true, text: unit, color: INK_SOFT, font },
        },
      },
      plugins: {
        tooltip: {
          displayColors: false,
          filter: (item) => item.dataIndex > 0,
          callbacks: {
            title: ([item]) =>
              item ? dateLabel(item.parsed.x ?? 0, { day: 'numeric', month: 'long' }) : '',
            label: (item) => `${formatNumber(item.parsed.y ?? 0)} ${unit}`,
            afterBody: ([item]) =>
              item
                ? [...LEVELS].reverse().map(({ key, label }) => {
                    const pace = (targets[key] * (item.parsed.x ?? 0)) / days;
                    return `${label} pace: ${formatNumber(Math.round(pace * 10) / 10)} ${unit}`;
                  })
                : [],
          },
        },
      },
    },
    plugins: [paceLines(resolution, days, font.family)],
  });
}

/** Dashed line from zero to each target, named at its end. */
function paceLines({ targets }: Resolution, days: number, family: string): Plugin<'line'> {
  return {
    id: 'paceLines',
    beforeDatasetsDraw({ ctx, scales }) {
      const { x, y } = scales as Record<string, LinearScale>;
      const ends = LEVELS.map(({ key, label }) => ({
        label,
        target: targets[key],
        lineY: y.getPixelForValue(targets[key]),
      })).reverse();

      ctx.save();
      ctx.strokeStyle = INK_SOFT;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      for (const { lineY } of ends) {
        ctx.beginPath();
        ctx.moveTo(x.getPixelForValue(0), y.getPixelForValue(0));
        ctx.lineTo(x.getPixelForValue(days), lineY);
        ctx.stroke();
      }

      ctx.fillStyle = INK;
      ctx.font = `12px ${family}`;
      ctx.textBaseline = 'middle';
      let previous = -Infinity;
      for (const { label, target, lineY } of ends) {
        // Moves a label down when the one above it is too close.
        const labelY = Math.max(lineY, previous + LABEL_HEIGHT);
        ctx.fillText(`${label} ${formatNumber(target)}`, x.getPixelForValue(days) + 8, labelY);
        previous = labelY;
      }
      ctx.restore();
    },
  };
}
