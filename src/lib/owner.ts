const OWNER_KEY = "shiguang.archive.owner";
let memoryKey = "";

export function getOwnerKey() {
  if (memoryKey) return memoryKey;
  try {
    const saved = window.localStorage.getItem(OWNER_KEY);
    if (saved) {
      memoryKey = saved;
      return saved;
    }
    memoryKey = `archive_${window.crypto.randomUUID()}`;
    window.localStorage.setItem(OWNER_KEY, memoryKey);
  } catch {
    memoryKey = `archive_${window.crypto.randomUUID()}`;
  }
  return memoryKey;
}
