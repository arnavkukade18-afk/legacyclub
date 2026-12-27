const SAVED_HACKATHONS_KEY = 'legacyclub_saved_hackathons';
const SAVED_PROJECTS_KEY = 'legacyclub_saved_projects';
const LIKED_PROJECTS_KEY = 'legacyclub_liked_projects';

function readStringArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeStringArray(key: string, values: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(Array.from(new Set(values))));
  } catch {
    // Ignore storage quota issues
  }
}

export function getSavedHackathons(): string[] {
  return readStringArray(SAVED_HACKATHONS_KEY);
}

export function toggleSavedHackathon(id: string): string[] {
  const current = getSavedHackathons();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  writeStringArray(SAVED_HACKATHONS_KEY, next);
  return next;
}

export function getSavedProjects(): string[] {
  return readStringArray(SAVED_PROJECTS_KEY);
}

export function toggleSavedProject(id: string): string[] {
  const current = getSavedProjects();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  writeStringArray(SAVED_PROJECTS_KEY, next);
  return next;
}

export function getLikedProjects(): string[] {
  return readStringArray(LIKED_PROJECTS_KEY);
}

export function toggleLikedProject(id: string): string[] {
  const current = getLikedProjects();
  const next = current.includes(id) ? current.filter((x) => x !== id) : [...current, id];
  writeStringArray(LIKED_PROJECTS_KEY, next);
  return next;
}

const COMPLETED_LESSONS_KEY = 'legacyclub_completed_lessons';

export function getCompletedLessons(): string[] {
  return readStringArray(COMPLETED_LESSONS_KEY);
}

export function toggleCompletedLesson(lessonId: string): string[] {
  const current = getCompletedLessons();
  const next = current.includes(lessonId)
    ? current.filter((x) => x !== lessonId)
    : [...current, lessonId];
  writeStringArray(COMPLETED_LESSONS_KEY, next);
  return next;
}
