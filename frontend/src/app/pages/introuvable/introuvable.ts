import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-introuvable',
  imports: [RouterLink],
  template: `
    <div class="wrap" style="padding-block: 64px">
      <h1 class="page-title">Page introuvable</h1>
      <p class="muted">Cette page n'existe pas ou a été déplacée.</p>
      <a class="btn btn-primary" routerLink="/">Retour à l'accueil</a>
    </div>
  `,
})
export class Introuvable {}
