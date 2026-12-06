import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { authErrorMessage } from './auth-feedback.js';

export interface Pilot {id:string; handle:string; email:string; createdAt:number;}
const mutation={headers:{'X-Forja-Client':'1'},withCredentials:true};
@Injectable({providedIn:'root'})
export class SessionService {
  private readonly http=inject(HttpClient);
  private readonly identity=signal<Pilot|null>(null);
  readonly pilot=this.identity.asReadonly();
  async register(handle:string,email:string,password:string):Promise<Pilot>{return firstValueFrom(this.http.post<Pilot>('/api/auth/register',{handle,email,password},mutation).pipe(timeout(75_000)));}
  async login(identifier:string,password:string):Promise<Pilot>{const p=await firstValueFrom(this.http.post<Pilot>('/api/auth/login',{identifier,password},mutation).pipe(timeout(75_000)));this.identity.set(p);return p;}
  async refresh():Promise<Pilot|null>{try{const p=await firstValueFrom(this.http.get<Pilot>('/api/auth/me',{withCredentials:true}).pipe(timeout(10_000)));this.identity.set(p);return p;}catch(e){this.identity.set(null);if(e instanceof HttpErrorResponse&&e.status===401)return null;throw e;}}
  async logout():Promise<void>{await firstValueFrom(this.http.post<void>('/api/auth/logout',{},mutation).pipe(timeout(15_000)));this.identity.set(null);}
}
export function friendlyError(error:unknown):string {return error instanceof HttpErrorResponse?authErrorMessage(error.status,error.error?.message):authErrorMessage(0);}
