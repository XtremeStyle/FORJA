import { Component, Directive, inject, signal, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, ActivatedRoute } from '@angular/router';
import { SessionService, friendlyError } from '../../core/session.service';
import { validateRegistration, validateLogin } from '../../core/validation.js';
import { ACCOUNT_CREATED, AUTH_WAIT_HINT, AUTH_WAIT_HINT_MS } from '../../core/auth-feedback.js';

@Directive()
abstract class AuthForm implements OnDestroy {
  protected readonly session=inject(SessionService);
  protected readonly router=inject(Router);
  readonly busy=signal(false);readonly visible=signal(false);readonly message=signal('');
  protected destroyed=false;
  private timer:ReturnType<typeof setTimeout>|undefined;
  ngOnDestroy():void{this.destroyed=true;clearTimeout(this.timer);}
  form={handle:'',email:'',identifier:'',password:'',confirm:''};
  protected abstract perform():Promise<void>;
  protected abstract validate():string;
  async submit():Promise<void>{if(this.busy())return;const error=this.validate();if(error){this.message.set(error);return;}this.busy.set(true);this.message.set('Conectando de forma segura…');
    this.timer=setTimeout(()=>{if(!this.destroyed)this.message.set(AUTH_WAIT_HINT);},AUTH_WAIT_HINT_MS);
    try{await this.perform();}catch(e){if(!this.destroyed)this.message.set(friendlyError(e));}finally{clearTimeout(this.timer);this.busy.set(false);}}
}
@Component({selector:'forja-login',imports:[FormsModule,RouterLink],templateUrl:'./login.html'})
export class LoginComponent extends AuthForm {
  constructor(){super();if(inject(ActivatedRoute).snapshot.queryParamMap.get('created')==='1')this.message.set(ACCOUNT_CREATED);}
  protected override validate(){return validateLogin(this.form);}
  protected override async perform(){await this.session.login(this.form.identifier,this.form.password);this.form.password='';if(!this.destroyed)await this.router.navigateByUrl('/hub');}
}
@Component({selector:'forja-register',imports:[FormsModule,RouterLink],templateUrl:'./register.html'})
export class RegisterComponent extends AuthForm {
  protected override validate(){return validateRegistration(this.form);}
  protected override async perform(){await this.session.register(this.form.handle,this.form.email,this.form.password);this.form.password='';this.form.confirm='';if(!this.destroyed)await this.router.navigateByUrl('/login?created=1');}
}
