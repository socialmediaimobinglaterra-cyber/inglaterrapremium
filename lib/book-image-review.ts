export type ImageReview = { page: number; photo: boolean; label: string; facade: boolean };
export const imageReviewSchema = {
  type: "object", additionalProperties: false, required: ["images"], properties: {
    images: { type: "array", items: {
      type: "object", additionalProperties: false, required: ["page", "photo", "label", "facade"],
      properties: { page: { type: "integer" }, photo: { type: "boolean" }, label: { type: "string" }, facade: { type: "boolean" } },
    } },
  },
};
export function normalizeImageReviews(value: unknown, pages: number[]): ImageReview[] {
  const images = (value as { images?: unknown })?.images;
  if (!Array.isArray(images)) throw new Error("Missing image review");
  return pages.map(page => {
    const matches = images.filter(row => row && row.page === page);
    if (matches.length !== 1 || typeof matches[0].photo !== "boolean") throw new Error("Incomplete image review");
    const row = matches[0];
    return { page, photo: row.photo, label: typeof row.label === "string" ? row.label.trim().slice(0, 150) : "", facade: row.photo && row.facade === true };
  });
}
export function suggestBookImages<T extends { page: number }>(pages: T[], reviews: ImageReview[]) {
  let selectedCount = 0;
  const candidates = pages.map(page => {
    const review = reviews.find(item => item.page === page.page);
    const selected = review?.photo === true && selectedCount++ < 20;
    return { ...page, selected, label: review?.label || "", facade: review?.facade ?? false };
  });
  const selected = candidates.filter(item => item.selected);
  return { candidates, cover: (selected.find(item => item.facade) ?? selected[0])?.page ?? null };
}
