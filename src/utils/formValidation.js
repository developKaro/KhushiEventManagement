const textTypes = new Set(["text", "email", "tel", "search", "url"]);

// Run this in form capture phase so every submit gets the same whitespace,
// browser type, min/max and required-field checks before its save handler runs.
export function validateFormSubmission(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;

  for (const field of form.querySelectorAll("input, textarea, select")) {
    field.setCustomValidity("");
    if (field.required && textTypes.has(field.type) && !field.value.trim()) {
      field.setCustomValidity("This field is required.");
    }
    const phone = field.value.trim();
    if (field.type === "tel" && phone
      && (!/^\+?[0-9()\s.-]+$/.test(phone) || phone.replace(/\D/g, "").length < 7 || phone.replace(/\D/g, "").length > 15)) {
      field.setCustomValidity("Enter a valid phone number (7–15 digits, spaces, or +()- allowed).");
    }
  }

  if (!form.checkValidity()) {
    event.preventDefault();
    event.stopPropagation();
    form.reportValidity();
  }
}

export function clearFieldValidation(event) {
  const field = event.target;
  if (typeof field?.setCustomValidity === "function") field.setCustomValidity("");
}
