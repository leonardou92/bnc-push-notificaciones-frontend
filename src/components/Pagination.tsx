type Props = {
  total: number;
  limit: number;
  page: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
};

export const Pagination = ({ total, limit, page, onPageChange, disabled }: Props) => {
  if (total === 0) return null;

  const totalPages = Math.ceil(total / limit);
  const canPrev = page > 0;
  const canNext = page + 1 < totalPages;

  const from = page * limit + 1;
  const to = Math.min((page + 1) * limit, total);

  return (
    <div className="pagination" aria-label="Paginación">
      <span className="pagination-info">
        Página {page + 1} de {totalPages} · Mostrando {from}-{to} de {total}
      </span>
      <div className="pagination-controls">
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          disabled={!canPrev || disabled}
          onClick={() => canPrev && onPageChange(page - 1)}
        >
          ‹
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          disabled={!canNext || disabled}
          onClick={() => canNext && onPageChange(page + 1)}
        >
          ›
        </button>
      </div>
    </div>
  );
};

