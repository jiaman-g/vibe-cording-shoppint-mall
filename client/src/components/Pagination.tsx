import './Pagination.css'

type PaginationProps = {
  page: number
  totalPages: number
  total: number
  onPageChange: (page: number) => void
  className?: string
}

export default function Pagination({
  page,
  totalPages,
  total,
  onPageChange,
  className = '',
}: PaginationProps) {
  if (totalPages <= 1) return null

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <nav
      className={`pagination${className ? ` ${className}` : ''}`}
      aria-label="페이지 네비게이션"
    >
      <button
        type="button"
        className="pagination-btn"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="이전 페이지"
      >
        이전
      </button>

      <ul className="pagination-pages">
        {pages.map((p) => (
          <li key={p}>
            <button
              type="button"
              className={`pagination-page${p === page ? ' pagination-page--active' : ''}`}
              onClick={() => onPageChange(p)}
              aria-current={p === page ? 'page' : undefined}
            >
              {p}
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        className="pagination-btn"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
        aria-label="다음 페이지"
      >
        다음
      </button>

      <p className="pagination-meta">
        총 {total}개 · {page}/{totalPages}페이지
      </p>
    </nav>
  )
}
