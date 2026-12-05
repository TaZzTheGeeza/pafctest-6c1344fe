/** Linked registrations identify children by guardian ID, even after a rename. */
export function registeredGuardianIds(registrations: ReadonlyArray<{ guardian_id?: string | null }>): Set<string> {
  return new Set(registrations.flatMap((registration) => registration.guardian_id ? [registration.guardian_id] : []));
}