/* Petites préférences du visiteur. Le stockage peut être refusé : on continue sans. */
export function recall(key: string): string | null {
  try {
    return localStorage.getItem("rekko-" + key);
  } catch {
    return null;
  }
}
export function store(key: string, value: string) {
  try {
    localStorage.setItem("rekko-" + key, value);
  } catch {
    /* navigation privée */
  }
}
