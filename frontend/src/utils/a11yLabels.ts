export function buildClassificationAnnouncement(label: string, confidencePct: number): string {
  return `Classified as ${label} with ${confidencePct.toFixed(1)} percent confidence.`;
}
