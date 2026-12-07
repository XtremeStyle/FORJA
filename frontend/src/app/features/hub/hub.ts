import { Component, OnInit, AfterViewInit, OnDestroy, ElementRef, inject, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionService, friendlyError } from '../../core/session.service';
import { mountMotion } from '../../shared/motion';
@Component({selector:'forja-hub',imports:[RouterLink],templateUrl:'./hub.html'})
export class HubComponent implements OnInit,AfterViewInit,OnDestroy {
  private readonly host=inject(ElementRef<HTMLElement>);private stopMotion=()=>{};
  private readonly session=inject(SessionService);private readonly router=inject(Router);private readonly status=signal('Comprobando sesión…');
  readonly canRetry=signal(false);
  private checking=false;
  readonly hasPilot=computed(()=>!!this.session.pilot());readonly pilotName=computed(()=>this.session.pilot()?.handle||'invitado');readonly pilotEmail=computed(()=>this.session.pilot()?.email||'Puedes crear una cuenta cuando quieras.');readonly pilotStatus=this.status.asReadonly();
  async ngOnInit(){await this.refresh();}
  ngAfterViewInit():void{this.stopMotion=mountMotion(this.host.nativeElement);}
  ngOnDestroy():void{this.stopMotion();}
  async refresh(){if(this.checking)return;this.checking=true;this.canRetry.set(false);this.status.set('Comprobando sesión…');try{const p=await this.session.refresh();this.status.set(p?'Tu perfil está sincronizado':'Modo invitado · listo para jugar');}catch{this.status.set('Servidor no disponible · puedes jugar como invitado.');this.canRetry.set(true);}finally{this.checking=false;}}
  async logout(){try{await this.session.logout();await this.router.navigateByUrl('/');}catch(e){this.status.set(friendlyError(e));}}
}
