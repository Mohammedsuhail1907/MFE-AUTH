import { Component } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { environment } from '../environment/environment';

@Component({
  selector: 'auth-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'auth';
  username: string = '';

  readonly languages: { code: string; label: string }[] =
    Array.isArray(environment.environment?.Languages) &&
    environment.environment.Languages.length
      ? environment.environment.Languages
      : [{ code: 'en', label: 'English' }];

  readonly defaultLanguage: string =
    environment.environment?.DefaultLanguage || 'en';

  constructor(private translate: TranslateService) {
    const supportedLanguages = this.languages.map(
      language => language.code
    );

    this.translate.addLangs(supportedLanguages);
    this.translate.setDefaultLang(this.defaultLanguage);

    const savedLang = localStorage.getItem('app-language');
    const browserLang = this.translate.getBrowserLang();

    const selectedLang =
      savedLang || browserLang || this.defaultLanguage;

    const languageToUse = supportedLanguages.includes(selectedLang)
      ? selectedLang
      : supportedLanguages.includes(this.defaultLanguage)
        ? this.defaultLanguage
        : supportedLanguages[0];

    this.translate.use(languageToUse);
  }

  switchLanguage(event: Event): void {
    const selectedLang = (event.target as HTMLSelectElement).value;

    const isSupported = this.languages.some(
      language => language.code === selectedLang
    );

    if (!isSupported) {
      return;
    }

    this.translate.use(selectedLang);
    localStorage.setItem('app-language', selectedLang);
  }
}