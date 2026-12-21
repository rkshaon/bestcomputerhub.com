// File: /utils/passwordPolicy.ts

export const PASSWORD_MIN_LENGTH = 8;

export interface PasswordPolicyCheck {
  label: string;
  /** Whether this rule can be checked client-side as the user types. */
  checkable: boolean;
  /** Only meaningful when checkable is true. */
  met: boolean;
}

/**
 * Mirrors Django's AUTH_PASSWORD_VALIDATORS on POST /api/v1/auth/register/
 * (MinimumLengthValidator, NumericPasswordValidator, UserAttributeSimilarityValidator,
 * CommonPasswordValidator), so sign-up shows the real policy instead of letting a
 * weak password fail only after a round trip to the backend (#299). The similarity
 * and common-password checks can't be replicated client-side, so they're shown as
 * static, non-checkable rules.
 */
export function checkPasswordPolicy(password: string): PasswordPolicyCheck[] {
  return [
    {
      label: `At least ${PASSWORD_MIN_LENGTH} characters`,
      checkable: true,
      met: password.length >= PASSWORD_MIN_LENGTH
    },
    {
      label: 'Not made up of only numbers',
      checkable: true,
      met: password.length > 0 && !/^\d+$/.test(password)
    },
    {
      label: "Not too similar to your name or email",
      checkable: false,
      met: false
    },
    {
      label: 'Not a commonly used password',
      checkable: false,
      met: false
    }
  ];
}
