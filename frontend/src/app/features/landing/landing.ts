import { AfterViewInit, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { mountChapterMotion } from '../../../../public/assets/chapter-motion.js';
import { mountMenuMusic } from '../../shared/menu-music.js';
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
    const root = this.host.nativeElement;
    this.destroy.onDestroy(mountChapterMotion(root));
    this.destroy.onDestroy(mountIntro(root));
    this.destroy.onDestroy(mountMenuMusic(root));
  }
}
