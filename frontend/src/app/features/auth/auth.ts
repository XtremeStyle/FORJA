import { notify } from '../../../../public/assets/alerts.js';
import { Component, DestroyRef, Directive, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ACCOUNT_CREATED, AUTH_WAIT_HINT, AUTH_WAIT_HINT_MS } from '../../core/auth-feedback.js';
import { SessionService, friendlyError } from '../../core/session.service';
import { validateLogin, validateRegistration } from '../../core/validation.js';

@Directive()
abstract class AuthForm {
  protected readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly destroy = inject(DestroyRef);

  readonly busy = signal(false);
  readonly visible = signal(false);
  readonly message = signal('');

  private hintTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    this.destroy.onDestroy(() => clearTimeout(this.hintTimer));
  }

  protected abstract validate(): string;
  protected abstract save(): Promise<unknown>;
  protected abstract clearPassword(): void;
  protected abstract readonly destination: string;

  async submit(): Promise<void> {
    if (this.busy()) return;
    const error = this.validate();
    if (error) {
      this.message.set(error);
      return;
    }

    this.busy.set(true);
    this.message.set('Conectando de forma segura…');
    this.hintTimer = setTimeout(() => this.message.set(AUTH_WAIT_HINT), AUTH_WAIT_HINT_MS);
    try {
      await this.save();
      this.clearPassword();
      if (!this.destroy.destroyed) {
        if (this.destination.endsWith('/index.html')) window.location.assign(this.destination);
        else await this.router.navigateByUrl(this.destination);
      }
    } catch (error) {
      if (!this.destroy.destroyed) {
        this.clearPassword();
        const message = friendlyError(error);
        this.message.set(message);
        void notify(message, 'error');
      }
    } finally {
      clearTimeout(this.hintTimer);
      this.busy.set(false);
    }
  }
}

@Component({
  selector: 'forja-login',
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
})
export class LoginComponent extends AuthForm {
  readonly form = { identifier: '', password: '' };
  protected readonly destination: string;

  constructor() {
    super();
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    const destination = query.get('destino');
    this.destination = ['career', 'equipment', 'championship'].includes(destination ?? '')
      ? `/${destination}/index.html` : '/hub';
    if (query.get('created') === '1') {
      this.message.set(ACCOUNT_CREATED);
    }
  }

  protected override validate(): string { return validateLogin(this.form); }
  protected override save(): Promise<unknown> { return this.session.login(this.form.identifier, this.form.password); }
  protected override clearPassword(): void { this.form.password = ''; }
}

@Component({
  selector: 'forja-register',
  imports: [FormsModule, RouterLink],
  templateUrl: './register.html',
})
export class RegisterComponent extends AuthForm {
  readonly form = { handle: '', email: '', password: '', confirm: '' };
  protected readonly destination = '/login?created=1';

  protected override validate(): string { return validateRegistration(this.form); }
  protected override save(): Promise<unknown> {
    return this.session.register(this.form.handle, this.form.email, this.form.password);
  }
  protected override clearPassword(): void {
    this.form.password = '';
    this.form.confirm = '';
  }
}
