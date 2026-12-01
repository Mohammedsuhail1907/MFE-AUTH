
import {
  Component,
  OnInit,
  AfterViewInit,
  Input,
  Output,
  EventEmitter,
  NgZone
} from '@angular/core';
import { ActivatedRoute } from '@angular/router';

import { AuthenticationService } from '../../core/services/authentication.service';
import { AlertService } from '../../core/services/alert.service';
import { environment } from '../../../environment/environment';

enum ForgotPasswordStep {
  USERNAME = 'username',
  OTP = 'otp',
  RESET_PASSWORD = 'reset-password'
}

@Component({
  selector: 'app-forgot-password',
  standalone: false,
  templateUrl: './forgot-password.component.html',
  styleUrls: ['./forgot-password.component.scss']
})
export class ForgotPasswordComponent implements OnInit, AfterViewInit {

  // Existing login component inputs
  @Input() companyId: number = 0;
  @Input() userType: any;
  @Input() clientCode: string = '';
  @Input() authConfigId: number = 0;

  // Event to return to the login screen
  @Output() backToLogin = new EventEmitter<void>();

  isGetOtpLoading = false;
  enteredUsername = '';
  otpKey: any;

  currentStep = ForgotPasswordStep.USERNAME;
  ForgotPasswordStep = ForgotPasswordStep;

  otpValue = '';
  ForgotpwdOTPlength = 6;
  isVerifyOtpLoading = false;

  // OTP display configuration
  otpDisplayMode: string =
    String(environment.environment?.OtpDisplayMode || 'multiple').toLowerCase();

  otpDigits: string[] = Array(this.ForgotpwdOTPlength).fill('');

  get isMultipleOtpMode(): boolean {
    return this.otpDisplayMode === 'multiple';
  }

  // Check whether all OTP digit boxes contain a valid digit
  get isOtpComplete(): boolean {
    return (
      this.otpDigits.length === this.ForgotpwdOTPlength &&
      this.otpDigits.every(digit => /^\d$/.test(digit))
    );
  }

  newPassword = '';
  confirmPassword = '';
  isResetPasswordLoading = false;

  // Google reCAPTCHA
  captchaToken = '';
  private recaptchaWidgetId: number | null = null;
  private readonly recaptchaSiteKey = '6LeckjkuAAAAAHSXrWQp3tZ0jG8mXT_QW4ThXUP3';

  constructor(
    private route: ActivatedRoute,
    private authService: AuthenticationService,
    private alertService: AlertService,
    private ngZone: NgZone
  ) {}

  ngOnInit(): void {
    this.route.queryParamMap.subscribe(params => {
      const companyId = params.get('companyId');
      const userType = params.get('userType');
      const clientCode = params.get('clientCode');
      const authConfigId = params.get('authConfigId');

      // Preserve values received from the parent component
      if (companyId !== null) {
        this.companyId = Number(companyId);
      }

      if (userType !== null) {
        this.userType = userType;
      }

      if (clientCode !== null) {
        this.clientCode = clientCode;
      }

      if (authConfigId !== null) {
        this.authConfigId = Number(authConfigId);
      }
    });
  }

  // Load Google reCAPTCHA after the view is initialized
  ngAfterViewInit(): void {
    this.loadRecaptcha();
  }

  // Load reCAPTCHA script
  loadRecaptcha(): void {
    const win = window as any;

    if (win.grecaptcha?.render) {
      this.renderRecaptcha();
      return;
    }

    if (document.getElementById('google-recaptcha-script')) {
      return;
    }

    win.onForgotPasswordRecaptchaLoad = () => {
      this.renderRecaptcha();
    };

    const script = document.createElement('script');
    script.id = 'google-recaptcha-script';
    script.src =
      'https://www.google.com/recaptcha/api.js?onload=onForgotPasswordRecaptchaLoad&render=explicit';
    script.async = true;
    script.defer = true;

    document.head.appendChild(script);
  }

  // Render reCAPTCHA checkbox
  private renderRecaptcha(): void {
    const win = window as any;
    const element = document.getElementById('forgot-password-recaptcha');

    if (!element || this.recaptchaWidgetId !== null || !win.grecaptcha) {
      return;
    }

    this.recaptchaWidgetId = win.grecaptcha.render(element, {
      sitekey: this.recaptchaSiteKey,

      callback: (token: string) => {
        this.ngZone.run(() => {
          this.captchaToken = token;
        });
      },

      'expired-callback': () => {
        this.ngZone.run(() => {
          this.captchaToken = '';
        });
      },

      'error-callback': () => {
        this.ngZone.run(() => {
          this.captchaToken = '';
        });
      }
    });
  }

  // Synchronize the OTP digit boxes with the complete OTP value
  private updateOtpValue(): void {
    this.otpValue = this.otpDigits.join('');
  }

  // Handle individual OTP digit input
  onOtpDigitInput(event: Event, index: number): void {
  const input = event.target as HTMLInputElement;
  const value = input.value.replace(/\D/g, '');

  // Keep only one digit in the current box
  const digit = value.slice(-1);

  input.value = digit;
  this.otpDigits[index] = digit;
  this.otpValue = this.otpDigits.join('');

  // Move focus after the current input event completes
  if (digit && index < this.ForgotpwdOTPlength - 1) {
    setTimeout(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>(
        '.otp-digit-input'
      );

      inputs[index + 1]?.focus();
    }, 0);
  }
}

  // Handle keyboard navigation between OTP boxes
  onOtpDigitKeydown(event: KeyboardEvent, index: number): void {
  const inputs = document.querySelectorAll<HTMLInputElement>(
    '.otp-digit-input'
  );

  const input = event.target as HTMLInputElement;

  if (event.key === 'Backspace') {
    if (!input.value && index > 0) {
      event.preventDefault();

      this.otpDigits[index - 1] = '';
      this.otpValue = this.otpDigits.join('');

      inputs[index - 1]?.focus();
    }
  }

  if (event.key === 'ArrowLeft' && index > 0) {
    event.preventDefault();
    inputs[index - 1]?.focus();
  }

  if (
    event.key === 'ArrowRight' &&
    index < this.ForgotpwdOTPlength - 1
  ) {
    event.preventDefault();
    inputs[index + 1]?.focus();
  }
}

  // Handle pasting the complete OTP
  onOtpPaste(event: ClipboardEvent): void {
    event.preventDefault();

    const pastedValue = event.clipboardData
      ?.getData('text')
      .replace(/\D/g, '')
      .slice(0, this.ForgotpwdOTPlength) || '';

    this.otpDigits = Array.from(
      { length: this.ForgotpwdOTPlength },
      (_, index) => pastedValue[index] || ''
    );

    this.updateOtpValue();

    const target = event.target as HTMLInputElement;
    const inputs = target
      .closest('.otp-multiple-input')
      ?.querySelectorAll<HTMLInputElement>('.otp-digit-input');

    // Keep displayed input values synchronized
    inputs?.forEach((input, index) => {
      input.value = this.otpDigits[index];
    });

    const focusIndex = Math.min(
      pastedValue.length,
      this.ForgotpwdOTPlength - 1
    );

    inputs?.[focusIndex]?.focus();
  }

  // Return to login screen
  onBackToLogin(): void {
    this.backToLogin.emit();
  }

  /* EXTRACT API ERROR MESSAGE */
  private getApiErrorMessage(error: any, fallback: string): string {
    return (
      error?.error?.Message ||
      error?.error?.message ||
      error?.Message ||
      error?.message ||
      (typeof error?.error === 'string' ? error.error : '') ||
      fallback
    );
  }

  /* SUBMIT USERNAME */
  onSubmit(event: Event): void {
    event.preventDefault();

    const form = event.target as HTMLFormElement;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    if (this.isGetOtpLoading) {
      return;
    }

    if (!this.companyId || !this.authConfigId || !this.userType) {
      this.alertService.showError(
        'Authentication details are missing. Please return to Login and try again.'
      );
      return;
    }

    // Check CAPTCHA verification
    if (!this.captchaToken) {
      this.alertService.showWarning(
        'Please complete the CAPTCHA verification.'
      );
      return;
    }

    const usernameInput =
      form.querySelector('#username') as HTMLInputElement;

    this.enteredUsername = usernameInput.value.trim();

    if (!this.enteredUsername) {
      return;
    }

    this.requestOtp();
  }

  /* REQUEST OTP */
  requestOtp(): void {
    if (this.isGetOtpLoading) {
      return;
    }

    this.isGetOtpLoading = true;

    const requestParams =
      'companyId=' + this.companyId +
      '&userType=' + encodeURIComponent(this.userType) +
      '&userName=' + encodeURIComponent(this.enteredUsername) +
      '&authConfigId=' + this.authConfigId +
      '&clientCode=' + encodeURIComponent(this.clientCode || '') +
      '&captchaToken=' + encodeURIComponent(this.captchaToken);

    this.authService.getUserOTP(requestParams).subscribe({
      next: (data: any) => {
        if (data && data.Status && data.Result?.OTPKey) {
          this.otpKey = data.Result.OTPKey;

          this.currentStep = ForgotPasswordStep.OTP;
          this.otpValue = '';
          this.otpDigits = Array(this.ForgotpwdOTPlength).fill('');

          // Display the actual API success message
          if (data.Message) {
            this.alertService.showSuccess(data.Message);
          }
        } else {
          // Display the actual API failure message
          this.alertService.showWarning(
            data?.Message || 'Unable to send OTP.'
          );
        }

        this.isGetOtpLoading = false;
      },
      error: (error: any) => {
        this.alertService.showError(
          this.getApiErrorMessage(
            error,
            'Failed to send OTP. Please try again.'
          )
        );

        this.isGetOtpLoading = false;
      }
    });
  }

  /* VERIFY OTP */
  onVerifyOtp(): void {
    // Synchronize OTP before verification
    if (this.isMultipleOtpMode) {
      this.updateOtpValue();

      if (!this.isOtpComplete) {
        return;
      }
    }

    if (
      !this.otpValue ||
      this.otpValue.length !== this.ForgotpwdOTPlength ||
      this.isVerifyOtpLoading
    ) {
      return;
    }

    this.isVerifyOtpLoading = true;

    const requestBody = JSON.stringify({
      UserId: this.otpKey,
      OTP: this.otpValue,
      ACID: this.authConfigId,
      CC: this.clientCode
    });

    this.authService.validateOTP(requestBody).subscribe({
      next: (data: any) => {
        if (data && data.Status && data.Result) {
          // Display the actual API success message
          if (data.Message) {
            this.alertService.showSuccess(data.Message);
          }

          this.currentStep = ForgotPasswordStep.RESET_PASSWORD;
        } else {
          // Display the actual API failure message
          this.alertService.showError(
            data?.Message || 'Invalid OTP. Please try again.'
          );
        }

        this.isVerifyOtpLoading = false;
      },
      error: (error: any) => {
        this.alertService.showError(
          this.getApiErrorMessage(
            error,
            'OTP verification failed. Please try again.'
          )
        );

        this.isVerifyOtpLoading = false;
      }
    });
  }
}
