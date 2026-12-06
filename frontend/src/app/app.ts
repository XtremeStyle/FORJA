import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HeaderComponent,FooterComponent } from './shared/layout';
@Component({selector:'app-root',imports:[RouterOutlet,HeaderComponent,FooterComponent],template:'<a class="skip-link" href="#main">Saltar al contenido</a><forja-header/><router-outlet/><forja-footer/>'})
export class AppComponent {}
