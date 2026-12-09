import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScrollMotionDirective } from '../../shared/motion';

@Component({
  selector: 'forja-about',
  imports: [RouterLink, ScrollMotionDirective],
  templateUrl: './about.html',
})
export class AboutComponent {}
