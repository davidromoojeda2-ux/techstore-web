import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import texts from '@techstore/i18n';

@Component({
  imports: [RouterOutlet],
  selector: 'erp-root',
  templateUrl: './app.html',
})
export class App {
  protected readonly texts = texts;
}
