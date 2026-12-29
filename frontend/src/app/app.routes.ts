import { Routes } from '@angular/router';
import { requireUser } from './auth';

export const routes: Routes = [
  { path: 'login', loadComponent: () => import('./login').then((m) => m.Login) },
  {
    path: '',
    canActivate: [requireUser],
    children: [
      { path: '', loadComponent: () => import('./dashboard').then((m) => m.Dashboard) },
      {
        path: 'resolutions/:id',
        loadComponent: () => import('./resolution-page').then((m) => m.ResolutionPage),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
