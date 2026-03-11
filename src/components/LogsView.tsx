import { useEffect, useMemo, useState } from 'react';
import { fetchLogs } from '../services/api';
import type { Log, PaginatedResponse } from '../services/api';
import { JsonModal } from './JsonModal';
import { Pagination } from './Pagination';
import { useDebounce } from '../hooks/useDebounce';

type Filters = {
  level: string;
  endpoint: string;
  statusCode: string;
};

const DEFAULT_LIMIT = 20;

const formatIsoDateTimeAmPm = (value: string | null | undefined) => {
  if (!value) return 'N/D';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

export const LogsView = () => {
  const [filters, setFilters] = useState<Filters>({
    level: '',
    endpoint: '',
    statusCode: '',
  });
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PaginatedResponse<Log> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceUnavailableRetries, setServiceUnavailableRetries] = useState(0);
  const [selectedDetails, setSelectedDetails] = useState<unknown | null>(null);

  const debouncedFilters = useDebounce(filters, 400);
  const apiPage = useMemo(() => page + 1, [page]);

  const fetchData = async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchLogs(
        {
          page: apiPage,
          limit: DEFAULT_LIMIT,
          level: debouncedFilters.level || undefined,
          endpoint: debouncedFilters.endpoint || undefined,
          statusCode: debouncedFilters.statusCode
            ? Number(debouncedFilters.statusCode)
            : undefined,
        },
        signal,
      );
      setData(response);
      setServiceUnavailableRetries(0);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Ocurrió un error inesperado al consultar los logs.';
      setError(message);
      if (message.includes('503')) {
        setServiceUnavailableRetries((prev) => prev + 1);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void fetchData(controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiPage, debouncedFilters]);

  const handleChange = (field: keyof Filters, value: string) => {
    setPage(0);
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const total = data?.total ?? data?.count ?? 0;
  const perPage = data?.perPage ?? DEFAULT_LIMIT;
  const currentFrom = total === 0 ? 0 : page * perPage + 1;
  const currentTo = Math.min((page + 1) * perPage, total);

  const sortedRows = useMemo(() => {
    if (!data?.rows) return [];
    return [...data.rows].sort((a, b) => {
      const da = new Date(a.createdAt).getTime();
      const db = new Date(b.createdAt).getTime();
      return db - da;
    });
  }, [data]);

  const errorsInPage = sortedRows.filter((log) => log.level === 'ERROR').length ?? 0;
  const warningsInPage = sortedRows.filter((log) => log.level === 'WARN').length ?? 0;

  return (
    <section className="card" aria-label="Logs de notificaciones">
      <header className="card-header">
        <div>
          <h2 className="card-title">Logs del servicio</h2>
          <p className="card-subtitle">
            Revisa eventos de error y auditoría por endpoint, código HTTP y nivel.
          </p>
        </div>
        <div className="card-metrics">
          <div className="metric-chip">
            <span className="metric-label">Errores (página)</span>
            <span className="metric-value metric-value--danger">{errorsInPage}</span>
          </div>
          <div className="metric-chip">
            <span className="metric-label">Warnings (página)</span>
            <span className="metric-value metric-value--warning">{warningsInPage}</span>
          </div>
        </div>
      </header>

      <div className="filters-grid" aria-label="Filtros de búsqueda de logs">
        <div className="field">
          <label className="field-label" htmlFor="l-level">
            Nivel
          </label>
          <select
            id="l-level"
            className="field-select"
            value={filters.level}
            onChange={(e) => handleChange('level', e.target.value)}
          >
            <option value="">Todos</option>
            <option value="ERROR">ERROR</option>
            <option value="WARN">WARN</option>
            <option value="INFO">INFO</option>
            <option value="DEBUG">DEBUG</option>
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="l-endpoint">
            Endpoint
          </label>
          <input
            id="l-endpoint"
            className="field-input"
            placeholder="/notifications, /logs..."
            value={filters.endpoint}
            onChange={(e) => handleChange('endpoint', e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="l-status">
            Código HTTP
          </label>
          <select
            id="l-status"
            className="field-select"
            value={filters.statusCode}
            onChange={(e) => handleChange('statusCode', e.target.value)}
          >
            <option value="">Todos</option>
            <option value="200">200</option>
            <option value="400">400</option>
            <option value="401">401</option>
            <option value="403">403</option>
            <option value="404">404</option>
            <option value="500">500</option>
            <option value="503">503</option>
          </select>
        </div>
        <div className="field">
          <span className="field-label">Acciones</span>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setFilters({
                  level: '',
                  endpoint: '',
                  statusCode: '',
                });
                setPage(0);
              }}
            >
              Limpiar filtros
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setPage(0);
                void fetchData();
              }}
            >
              Actualizar
            </button>
          </div>
        </div>
      </div>

      <div className="status-bar">
        <div>
          <span className="status-text">
            <span className="dot" />
            <span>
              {loading
                ? 'Consultando servicio de logs...'
                : `Mostrando ${currentFrom}-${currentTo} de ${total} registros`}
            </span>
          </span>
        </div>
        <div className="status-bar-right">
          {serviceUnavailableRetries > 0 && (
            <span className="status-text status-text-warning">
              <span className="dot" />
              <span>La base de datos no está disponible (503). Intenta de nuevo más tarde.</span>
            </span>
          )}
          {error && !error.includes('503') && (
            <span className="status-text status-text-error">
              <span className="dot" />
              <span>{error}</span>
            </span>
          )}
        </div>
      </div>

      <div className="table-wrapper" aria-live="polite">
        <div className="table-scroll">
          <table className="table">
            <thead>
              <tr>
                <th>#</th>
                <th>Nivel</th>
                <th>Código</th>
                <th>Endpoint</th>
                <th>Mensaje</th>
                <th>Detalles</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <>
                  {Array.from({ length: 8 }).map((_, index) => (
                    <tr key={index} className="skeleton-row">
                      {Array.from({ length: 7 }).map((__, cellIndex) => (
                        <td key={cellIndex}>
                          <div className="skeleton-cell" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </>
              )}
              {!loading && (data?.rows.length ?? 0) === 0 && (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      No se encontraron logs con los filtros aplicados.
                    </div>
                  </td>
                </tr>
              )}
              {!loading &&
                sortedRows.map((log, index) => (
                  <tr key={log.id}>
                    <td className="cell-muted">{currentFrom + index}</td>
                    <td>
                      <span
                        className="badge badge-pill"
                        style={{
                          borderColor:
                            log.level === 'ERROR'
                              ? 'rgba(239,68,68,0.7)'
                              : log.level === 'WARN'
                                ? 'rgba(249,115,22,0.8)'
                                : 'rgba(59,130,246,0.8)',
                          background:
                            log.level === 'ERROR'
                              ? 'rgba(127,29,29,0.25)'
                              : log.level === 'WARN'
                                ? 'rgba(120,53,15,0.25)'
                                : 'rgba(30,64,175,0.3)',
                          color:
                            log.level === 'ERROR'
                              ? '#fecaca'
                              : log.level === 'WARN'
                                ? '#fed7aa'
                                : '#bfdbfe',
                        }}
                      >
                        {log.level}
                      </span>
                    </td>
                    <td className="cell-muted">{log.statusCode}</td>
                    <td className="cell-muted">{log.endpoint}</td>
                    <td className="cell-muted">{log.message}</td>
                    <td>
                      {log.details ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => setSelectedDetails(log.details)}
                        >
                          {'</>'}
                        </button>
                      ) : (
                        <span className="cell-muted">—</span>
                      )}
                    </td>
                    <td className="cell-muted">{formatIsoDateTimeAmPm(log.createdAt)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <Pagination
          total={total}
          limit={perPage}
          page={page}
          onPageChange={setPage}
          disabled={loading}
        />
      </div>

      {selectedDetails != null ? (
        <JsonModal
          title="Detalles del log"
          value={selectedDetails}
          onClose={() => setSelectedDetails(null)}
        />
      ) : null}
    </section>
  );
};

