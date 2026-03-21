export type ATSPlatform = 'greenhouse' | 'lever' | null;

export function detectATS(): ATSPlatform {
  const url = window.location.href;
  if (
    url.includes('boards.greenhouse.io') ||
    url.includes('jobs.greenhouse.io') ||
    url.includes('job-boards.greenhouse.io')
  ) {
    return 'greenhouse';
  }
  if (url.includes('jobs.lever.co')) {
    return 'lever';
  }
  return null;
}
