// The email addresses Drover's feedback endpoint accepts (zod's z.email()), up to 254 characters.
// The form and the main process (src/main/feedback.ts) both check it.
export const MAX_EMAIL = 254
const EMAIL = /^(?:[A-Za-z0-9_'+\-]+\.)*[A-Za-z0-9_'+\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\-]*\.)+[A-Za-z]{2,}$/

/** Whether Drover takes `email` once trimmed; an empty one means no email. */
export function isFeedbackEmail(email: string): boolean {
  const address = email.trim()
  return address === "" || (address.length <= MAX_EMAIL && EMAIL.test(address))
}
