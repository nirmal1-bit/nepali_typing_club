/** Show combining marks on a dotted circle so they render on their own. */
export function display(k: string) { return /^[\u093E-\u094D\u0901-\u0903]/.test(k) ? '\u25cc' + k : k }
