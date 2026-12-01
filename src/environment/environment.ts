
class Environment {

  public production: boolean;
  public environment: any = {};

  constructor() {
    this.production = false;

    // Default OTP display configuration
    this.environment = {
      OtpDisplayMode: 'multiple'
    };
  }

  setEnvironment(config: any) {
    console.log('dynamicService call in env', config);

    this.production = config.production || false;

    this.environment = {
      OtpDisplayMode: 'multiple',
      ...config
    };
  }
}

export const environment = new Environment();
