const storageKey = "calendar:opened-doors";
let fallback: string | undefined;

export function openedDoorsSnapshot() {
  if (fallback !== undefined) return fallback;
  try {
    return localStorage.getItem(storageKey) ?? "";
  } catch {
    return "";
  }
}

export function subscribeToOpenedDoors(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(storageKey, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(storageKey, onChange);
  };
}

export function openDoor(day: number) {
  const doors = new Set(openedDoorsSnapshot().split(",").filter(Boolean));
  doors.add(String(day));
  const value = [...doors].join(",");
  try {
    localStorage.setItem(storageKey, value);
    fallback = undefined;
  } catch {
    fallback = value;
  }
  window.dispatchEvent(new Event(storageKey));
}
