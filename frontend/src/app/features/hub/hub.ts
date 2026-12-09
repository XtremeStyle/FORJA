import { inviteToLogin } from '../../../../public/assets/alerts.js';
import { AfterViewInit, Component, DestroyRef, ElementRef, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { SessionService, friendlyError } from '../../core/session.service';
import { mountChapterMotion } from '../../../../public/assets/chapter-motion.js';
import { ScrollMotionDirective } from '../../shared/motion';

@Component({
  selector: 'forja-hub',
  imports: [RouterLink, ScrollMotionDirective],
  templateUrl: './hub.html',
})
export class HubComponent implements OnInit, AfterViewInit {
  private readonly destroy = inject(DestroyRef);
  private readonly session = inject(SessionService);
  private readonly router = inject(Router);

  private checking = false;
  readonly signingOut = signal(false);
  readonly canRetry = signal(false);
  readonly pilotStatus = signal('Comprobando sesión…');
  readonly hasPilot = computed(() => this.session.pilot() !== null);
  readonly pilotName = computed(() => this.session.pilot()?.handle ?? 'invitado');
  readonly pilotEmail = computed(() => this.session.pilot()?.email ?? 'Puedes crear una cuenta cuando quieras.');

  private readonly host = inject(ElementRef<HTMLElement>);

  ngAfterViewInit(): void {
    const root = this.host.nativeElement;
    this.destroy.onDestroy(mountChapterMotion(root));
  }

  ngOnInit(): void {
    void this.refresh();
  }

  async refresh(): Promise<void> {
    if (this.checking || this.signingOut()) return;
    this.checking = true;
    this.canRetry.set(false);
    this.pilotStatus.set('Comprobando sesión…');

    try {
      const pilot = await this.session.refresh();
      this.pilotStatus.set(pilot ? 'Tu perfil está sincronizado' : 'Modo invitado · entrenamiento, duelos y primer circuito');
    } catch {
      this.pilotStatus.set('Servidor no disponible · puedes jugar como invitado.');
      this.canRetry.set(true);
    } finally {
      this.checking = false;
    }
  }

  access(event: MouseEvent): void {
    if (this.hasPilot()) return;
    event.preventDefault();
    void inviteToLogin();
  }

  async logout(): Promise<void> {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    try {
      await this.session.logout();
      if (!this.destroy.destroyed) await this.router.navigateByUrl('/');
    } catch (error) {
      this.pilotStatus.set(friendlyError(error));
    } finally {
      this.signingOut.set(false);
    }
  }
}
