
import { Component } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import {
  LANGUAGE_CONFIG,
  DEFAULT_LANGUAGE
} from './core/constants/language.constants';
@Component({
  selector: 'auth-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.scss'
})
export class AppComponent {
  title = 'auth';
  username: string = '';

  readonly languages = LANGUAGE_CONFIG;

  constructor(private translate: TranslateService) {
    const supportedLanguages = this.languages.map(language => language.code);

    this.translate.addLangs(supportedLanguages);
    this.translate.setDefaultLang(DEFAULT_LANGUAGE);

    const savedLang = localStorage.getItem('app-language');
    const browserLang = this.translate.getBrowserLang();

    const selectedLang = savedLang || browserLang || DEFAULT_LANGUAGE;

    const languageToUse = supportedLanguages.includes(selectedLang)
      ? selectedLang
      : DEFAULT_LANGUAGE;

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
