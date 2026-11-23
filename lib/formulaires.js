// Validation partagée par tous les formulaires du site.
export const okMail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
