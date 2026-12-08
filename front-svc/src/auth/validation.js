// Deliberately loose: catches typos, leaves real validation to the backend.
export const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
