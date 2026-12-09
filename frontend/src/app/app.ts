import { ViewportScroller } from '@angular/common';
import { Component, ElementRef, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { FooterComponent, HeaderComponent } from './shared/layout';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, HeaderComponent, FooterComponent],
  template: `
    <a class="skip-link" href="#main" (click)="skipToContent($event)">Saltar al contenido</a>
    <forja-header />
    <router-outlet />
    <forja-footer />
  `,
})
export class AppComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly viewport = inject(ViewportScroller);

  constructor() {
    this.viewport.setOffset(() => [
      0, (this.host.nativeElement.querySelector('header')?.offsetHeight ?? 0) + 12,
    ]);
  }

  skipToContent(event: MouseEvent): void {
    event.preventDefault();
    this.viewport.scrollToAnchor('main', { behavior: 'instant' });
  }
}
