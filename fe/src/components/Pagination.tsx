interface Props {
  page: number;
  limit: number;
  total: number;
  onChange: (page: number) => void;
}

/** Prev / next controls for a paginated list. Hidden when everything fits on one page. */
export function Pagination({ page, limit, total, onChange }: Props) {
  const pages = Math.max(1, Math.ceil(total / limit));
  if (pages <= 1) return null;
  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);
  return (
    <div className="pagination">
      <span className="muted">
        {first}–{last} of {total}
      </span>
      <button type="button" className="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ‹ Prev
      </button>
      <span className="muted">
        Page {page} / {pages}
      </span>
      <button type="button" className="secondary" disabled={page >= pages} onClick={() => onChange(page + 1)}>
        Next ›
      </button>
    </div>
  );
}
