import { AfterViewInit, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mountIntro } from '../../shared/intro.js';
import { ScrollMotionDirective } from '../../shared/motion';

@Component({
  selector: 'forja-landing',
  imports: [RouterLink, ScrollMotionDirective],
  templateUrl: './landing.html',
})
export class LandingComponent implements AfterViewInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroy = inject(DestroyRef);

  ngAfterViewInit(): void {
    this.destroy.onDestroy(mountIntro(this.host.nativeElement));
  }
}
