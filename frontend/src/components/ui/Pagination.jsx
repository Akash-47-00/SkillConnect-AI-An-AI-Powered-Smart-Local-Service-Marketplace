import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPages(currentPage, totalPages) {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages = new Set([1, totalPages, currentPage - 1, currentPage, currentPage + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);

  const items = [];
  for (let i = 0; i < sorted.length; i += 1) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) {
      items.push(`ellipsis-${sorted[i - 1]}`);
    }
    items.push(sorted[i]);
  }
  return items;
}

export default function Pagination({
  page = 1,
  limit = 10,
  total = 0,
  totalPages,
  onPageChange,
  className = "",
}) {
  const count = totalPages ?? Math.max(1, Math.ceil(total / Math.max(1, limit)));
  if (count <= 1) return null;

  const current = Math.min(Math.max(1, page), count);
  const items = buildPages(current, count);

  return (
    <nav className={`ui-pagination ${className}`.trim()} aria-label="Pagination">
      <button
        type="button"
        className="ui-pagination__page"
        disabled={current <= 1}
        aria-label="Previous page"
        onClick={() => onPageChange?.(current - 1)}
      >
        <ChevronLeft size={16} aria-hidden="true" />
      </button>

      {items.map((item) => {
        if (typeof item === "string") {
          return (
            <span key={item} aria-hidden="true">
              …
            </span>
          );
        }

        const active = item === current;
        return (
          <button
            key={item}
            type="button"
            aria-current={active ? "page" : undefined}
            className={`ui-pagination__page ${active ? "ui-pagination__page--active" : ""}`.trim()}
            onClick={() => onPageChange?.(item)}
          >
            {item}
          </button>
        );
      })}

      <button
        type="button"
        className="ui-pagination__page"
        disabled={current >= count}
        aria-label="Next page"
        onClick={() => onPageChange?.(current + 1)}
      >
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </nav>
  );
}
