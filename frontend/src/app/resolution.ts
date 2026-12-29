import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

export type Kind = 'TOTAL' | 'DECREASE';
export type Level = 'NONE' | 'OK' | 'GOOD' | 'GREAT';

export interface Targets {
  ok: number;
  good: number;
  great: number;
}

export interface ResolutionRequest {
  title: string;
  unit: string;
  kind: Kind;
  startValue: number | null;
  year: number;
  targets: Targets;
}

export interface Entry {
  id: number;
  date: string;
  value: number;
  note: string | null;
  /** Progress towards the targets right after this entry. */
  progress: number;
}

export interface Resolution extends ResolutionRequest {
  id: number;
  progress: number;
  level: Level;
  entries: Entry[];
}

export const LEVELS = [
  { key: 'ok', label: 'OK' },
  { key: 'good', label: 'Good' },
  { key: 'great', label: 'Great' },
] as const;

export const LEVEL_LABELS: Record<Level, string> = {
  NONE: 'No level reached yet',
  OK: 'OK reached',
  GOOD: 'Good reached',
  GREAT: 'Great reached',
};

@Injectable({ providedIn: 'root' })
export class ResolutionApi {
  private readonly http = inject(HttpClient);

  save(request: ResolutionRequest, id?: number): Promise<Resolution> {
    return firstValueFrom(
      id === undefined
        ? this.http.post<Resolution>('/api/resolutions', request)
        : this.http.put<Resolution>(`/api/resolutions/${id}`, request),
    );
  }

  delete(id: number): Promise<unknown> {
    return firstValueFrom(this.http.delete(`/api/resolutions/${id}`));
  }

  addEntry(id: number, entry: { date: string; value: number; note: string }): Promise<Resolution> {
    return firstValueFrom(this.http.post<Resolution>(`/api/resolutions/${id}/entries`, entry));
  }

  deleteEntry(id: number, entryId: number): Promise<Resolution> {
    return firstValueFrom(
      this.http.delete<Resolution>(`/api/resolutions/${id}/entries/${entryId}`),
    );
  }
}

export function errorMessage(error: unknown): string {
  const detail = error instanceof HttpErrorResponse ? error.error?.detail : undefined;
  return detail ?? "That didn't save. Check your connection and try again.";
}
