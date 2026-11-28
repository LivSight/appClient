/** Whether to fire `ecran_charge` for the current ready transition. */
export function shouldEmitEcranCharge(input: {
  ready: boolean;
  alreadyEmitted: boolean;
}): boolean {
  return input.ready && !input.alreadyEmitted;
}
