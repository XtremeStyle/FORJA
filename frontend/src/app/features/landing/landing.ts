import { Component, ElementRef, AfterViewInit, OnDestroy, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mountMotion } from '../../shared/motion';
import { mountIntro } from '../../shared/intro.js';
@Component({selector:'forja-landing',imports:[RouterLink],templateUrl:'./landing.html'})
export class LandingComponent implements AfterViewInit,OnDestroy {
  private readonly host=inject(ElementRef<HTMLElement>);private dispose=()=>{};
  ngAfterViewInit():void{const stopMotion=mountMotion(this.host.nativeElement);
    const stopIntro=mountIntro(this.host.nativeElement);
    this.dispose=()=>{stopIntro();stopMotion();};}
  ngOnDestroy():void{this.dispose();}
}
