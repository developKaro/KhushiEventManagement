export async function run(query) {
  const { data, error } = await query;
  if (error) throw error;
  return data;
}

export function requireId(value, label = "id") {
  if (!value) throw new Error(`${label} is required.`);
  return value;
}

export function cleanText(value) {
  return typeof value === "string" ? value.trim() : value;
}
