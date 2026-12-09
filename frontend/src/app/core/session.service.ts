import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { authErrorMessage } from './auth-feedback.js';

export interface Pilot {
  id: string;
  handle: string;
  email: string;
  createdAt: number;
}

const AUTH_API = '/api/auth';
const mutation = { headers: { 'X-Forja-Client': '1' }, withCredentials: true };
const AUTH_TIMEOUT = 75_000;

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly http = inject(HttpClient);
  private readonly identity = signal<Pilot | null>(null);
  private version = 0;
  private pendingRefresh?: Promise<Pilot | null>;

  readonly pilot = this.identity.asReadonly();

  register(handle: string, email: string, password: string): Promise<Pilot> {
    return firstValueFrom(this.http.post<Pilot>(`${AUTH_API}/register`, { handle, email, password }, mutation)
      .pipe(timeout(AUTH_TIMEOUT)));
  }

  async login(identifier: string, password: string): Promise<Pilot> {
    const pilot = await firstValueFrom(this.http.post<Pilot>(`${AUTH_API}/login`, { identifier, password }, mutation)
      .pipe(timeout(AUTH_TIMEOUT)));
    this.updateSession(pilot);
    return pilot;
  }

  refresh(): Promise<Pilot | null> {
    if (this.pendingRefresh) return this.pendingRefresh;
    const request = this.fetchPilot(this.version).finally(() => {
      if (this.pendingRefresh === request) this.pendingRefresh = undefined;
    });
    this.pendingRefresh = request;
    return request;
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.http.post<void>(`${AUTH_API}/logout`, {}, mutation).pipe(timeout(15_000)));
    this.updateSession(null);
  }

  private updateSession(pilot: Pilot | null): void {
    this.version++;
    this.pendingRefresh = undefined;
    this.identity.set(pilot);
  }

  private async fetchPilot(version: number): Promise<Pilot | null> {
    try {
      const pilot = await firstValueFrom(this.http.get<Pilot>(`${AUTH_API}/me`, { withCredentials: true })
        .pipe(timeout(10_000)));
      if (version === this.version) this.identity.set(pilot);
    } catch (error) {
      if (version !== this.version) return this.identity();
      this.identity.set(null);
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) throw error;
    }
    return this.identity();
  }
}

export function friendlyError(error: unknown): string {
  return error instanceof HttpErrorResponse
    ? authErrorMessage(error.status, error.error?.message)
    : authErrorMessage(0);
}
