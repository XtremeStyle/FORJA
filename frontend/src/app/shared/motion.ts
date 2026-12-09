import { AfterViewInit, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { mountMotion } from '../../../public/assets/scroll-motion.js';

@Directive({ selector: '[forjaMotion]' })
export class ScrollMotionDirective implements AfterViewInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly destroy = inject(DestroyRef);

  ngAfterViewInit(): void {
    this.destroy.onDestroy(mountMotion(this.host.nativeElement));
  }
}
