/** Context Level Stealth Configurations */
export interface ContextPatchConfig {
  // whether stealth patches are active
  stealthEnabled: boolean;

  // whether fingerprint evasion is active
  fingerprintEvasionEnabled: boolean;

  // whether CAPTCHA solving's enabled
  captchaSolvingEnabled: boolean;
}

export const createDefaultConfig = (): ContextPatchConfig => {
  return {
    stealthEnabled: true,
    fingerprintEvasionEnabled: false,
    captchaSolvingEnabled: false,
  };
};
