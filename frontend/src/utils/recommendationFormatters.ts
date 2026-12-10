export function formatInstructionSteps(steps: string[]): string[] {
  return steps.map((step, idx) => `${idx + 1}. ${step.trim()}`);
}
