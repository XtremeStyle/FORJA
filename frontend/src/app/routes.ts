import { Routes } from '@angular/router';
export const routes:Routes=[
 {path:'',title:'FORJA — Bot League',loadComponent:()=>import('./features/landing/landing').then(m=>m.LandingComponent)},
 {path:'login',title:'Ingresar — FORJA',loadComponent:()=>import('./features/auth/auth').then(m=>m.LoginComponent)},
 {path:'register',title:'Crear cuenta — FORJA',loadComponent:()=>import('./features/auth/auth').then(m=>m.RegisterComponent)},
 {path:'hub',title:'Centro de operaciones — FORJA',loadComponent:()=>import('./features/hub/hub').then(m=>m.HubComponent)},
 {path:'about',title:'Sobre el desarrollador — FORJA',loadComponent:()=>import('./features/about/about').then(m=>m.AboutComponent)},
 {path:'**',redirectTo:''}
];
