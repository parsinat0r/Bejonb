type PopGuard = (event?: Event, overlayOpen?: boolean) => boolean;

/** Modal history layers register a guard here so they own their Back entry first. */
export const popGuard: { fn?: PopGuard } = {};
