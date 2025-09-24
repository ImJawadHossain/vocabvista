// Spaced Repetition System (SRS) intervals in days
const SRS_INTERVALS = [1, 3, 7, 14, 30, 90, 180, 365];

export function calculateNextReviewDate(correct: boolean, currentLevel: number): Date {
  const now = new Date();
  let nextLevel = currentLevel;
  
  if (correct) {
    // Move to next level if answer was correct
    nextLevel = Math.min(currentLevel + 1, SRS_INTERVALS.length - 1);
  } else {
    // Reset to beginning if answer was wrong
    nextLevel = 0;
  }
  
  const daysToAdd = SRS_INTERVALS[nextLevel];
  const nextReviewDate = new Date(now);
  nextReviewDate.setDate(now.getDate() + daysToAdd);
  
  return nextReviewDate;
}

export function getSRSInterval(level: number): number {
  return SRS_INTERVALS[Math.min(level, SRS_INTERVALS.length - 1)];
}

export function isWordDueForReview(nextReviewDate: string | Date | null): boolean {
  if (!nextReviewDate) return false;
  
  const now = new Date();
  const reviewDate = new Date(nextReviewDate);
  
  return reviewDate <= now;
}
