import { useEffect, useMemo, useState } from 'react';
import { fetchNotifications } from '../services/api';
import type { Notification, PaginatedResponse } from '../services/api';
import { JsonModal } from './JsonModal';
import { Pagination } from './Pagination';
import { useDebounce } from '../hooks/useDebounce';

type Filters = {
  originBankReference: string;
  destinationBankReference: string;
  txDate: string;
  processed: string;
  amount: string;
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

const formatTxHourAmPm = (value: string | null | undefined) => {
  if (!value) return 'N/D';
  // Soporta "HHmm", "HHmmss" o "HH:mm[:ss]"
  let h = 0;
  let m = 0;
  const cleaned = value.replace(/[^0-9]/g, '');
  if (cleaned.length >= 4) {
    h = Number(cleaned.slice(0, 2));
    m = Number(cleaned.slice(2, 4));
  }
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  const date = new Date();
  date.setHours(h, m, 0, 0);
  return date.toLocaleTimeString('es-VE', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
};

const formatTxDate = (value: string | null | undefined) => {
  if (!value) return 'N/D';
  // Espera yyyyMMdd
  if (value.length !== 8) return value;
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(4, 6)) - 1;
  const day = Number(value.slice(6, 8));
  const d = new Date(year, month, day);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('es-VE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

export const NotificationsView = () => {
  const [filters, setFilters] = useState<Filters>({
    originBankReference: '',
    destinationBankReference: '',
    txDate: '',
    processed: '',
    amount: '',
  });
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PaginatedResponse<Notification> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceUnavailableRetries, setServiceUnavailableRetries] = useState(0);
  const [selectedRaw, setSelectedRaw] = useState<unknown | null>(null);

  const debouncedFilters = useDebounce(filters, 400);

  const apiPage = useMemo(() => page + 1, [page]);

  const fetchData = async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchNotifications(
        {
          page: apiPage,
          limit: DEFAULT_LIMIT,
          originBankReference: debouncedFilters.originBankReference || undefined,
          destinationBankReference: debouncedFilters.destinationBankReference || undefined,
          txDate: debouncedFilters.txDate ? debouncedFilters.txDate.replaceAll('-', '') : undefined,
          processed:
            debouncedFilters.processed === ''
              ? undefined
              : debouncedFilters.processed === 'true',
          amount: debouncedFilters.amount || undefined,
        },
        signal,
      );
      setData(response);
      setServiceUnavailableRetries(0);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Ocurrió un error inesperado al consultar la API.';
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
      const da = new Date(a.receivedAt).getTime();
      const db = new Date(b.receivedAt).getTime();
      return db - da;
    });
  }, [data]);

  const processedInPage = sortedRows.filter((n) => n.processed).length ?? 0;
  const pendingInPage = sortedRows.length - processedInPage;

  return (
    <section className="card" aria-label="Transacciones BNC">
      <header className="card-header">
        <div>
          <h2 className="card-title">Transacciones recibidas</h2>
          <p className="card-subtitle">
            Explora las notificaciones entrantes, filtra por referencia, estado y fecha de
            procesamiento.
          </p>
        </div>
        <div className="card-metrics">
          <div className="metric-chip">
            <span className="metric-label">Procesadas (página)</span>
            <span className="metric-value metric-value--success">{processedInPage}</span>
          </div>
          <div className="metric-chip">
            <span className="metric-label">Pendientes (página)</span>
            <span className="metric-value metric-value--warning">{pendingInPage}</span>
          </div>
        </div>
      </header>

      <div className="filters-grid" aria-label="Filtros de búsqueda de notificaciones">
        <div className="field">
          <label className="field-label" htmlFor="f-origin">
            Ref. origen
          </label>
          <input
            id="f-origin"
            className="field-input"
            placeholder="Referencia del banco origen"
            value={filters.originBankReference}
            onChange={(e) => handleChange('originBankReference', e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="f-destination">
            Ref. destino
          </label>
          <input
            id="f-destination"
            className="field-input"
            placeholder="Referencia del banco destino"
            value={filters.destinationBankReference}
            onChange={(e) => handleChange('destinationBankReference', e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="f-date">
            Fecha transacción
          </label>
          <input
            id="f-date"
            className="field-input"
            type="date"
            value={filters.txDate}
            onChange={(e) => handleChange('txDate', e.target.value)}
          />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="f-processed">
            Procesada
          </label>
          <select
            id="f-processed"
            className="field-select"
            value={filters.processed}
            onChange={(e) => handleChange('processed', e.target.value)}
          >
            <option value="">Todas</option>
            <option value="true">Solo procesadas</option>
            <option value="false">Solo pendientes</option>
          </select>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="f-amount">
            Monto
          </label>
          <input
            id="f-amount"
            className="field-input"
            placeholder='Ej: "123.45"'
            value={filters.amount}
            onChange={(e) => handleChange('amount', e.target.value)}
          />
        </div>
        <div className="field">
          <span className="field-label">Acciones</span>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setFilters({
                  originBankReference: '',
                  destinationBankReference: '',
                  txDate: '',
                  processed: '',
                  amount: '',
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
                ? 'Consultando servicio de notificaciones...'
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
                <th>Tipo</th>
                <th>Monto</th>
                <th>Moneda</th>
                <th>Banco origen</th>
                <th>Ref. origen</th>
                <th>Banco destino</th>
                <th>Ref. destino</th>
                <th>Fecha tx</th>
                <th>Hora tx</th>
                <th>Recibida</th>
                <th>Procesada</th>
                <th>Errores</th>
                <th>Raw</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <>
                  {Array.from({ length: 8 }).map((_, index) => (
                    <tr key={index} className="skeleton-row">
                      {Array.from({ length: 14 }).map((__, cellIndex) => (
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
                  <td colSpan={14}>
                    <div className="empty-state">
                      No se encontraron notificaciones con los filtros aplicados.
                    </div>
                  </td>
                </tr>
              )}
              {!loading &&
                sortedRows.map((n, index) => (
                  <tr key={n.id}>
                    <td className="cell-muted">{currentFrom + index}</td>
                    <td>
                      <span className="pill">{n.paymentType ?? 'N/D'}</span>
                    </td>
                    <td className="cell-amount">{n.amount}</td>
                    <td className="cell-muted">{n.currencyCode}</td>
                    <td className="cell-muted">{n.originBankCode}</td>
                    <td className="cell-muted">{n.originBankReference}</td>
                    <td className="cell-muted">{n.destinationBankCode ?? 'N/D'}</td>
                    <td className="cell-muted">{n.destinationBankReference ?? 'N/D'}</td>
                    <td className="cell-muted">{formatTxDate(n.txDate)}</td>
                    <td className="cell-muted">{formatTxHourAmPm(n.txHour)}</td>
                    <td className="cell-muted">{formatIsoDateTimeAmPm(n.receivedAt)}</td>
                    <td>
                      {n.processed ? (
                        <span className="badge badge-success badge-pill">Procesada</span>
                      ) : (
                        <span className="badge badge-danger badge-pill">Pendiente</span>
                      )}
                    </td>
                    <td>
                      {n.validationErrors ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => setSelectedRaw(n.validationErrors)}
                        >
                          !
                        </button>
                      ) : (
                        <span className="cell-muted">—</span>
                      )}
                    </td>
                    <td>
                      {n.raw ? (
                        <button
                          type="button"
                          className="btn btn-ghost btn-icon"
                          onClick={() => setSelectedRaw(n.raw)}
                        >
                          {'</>'}
                        </button>
                      ) : (
                        <span className="cell-muted">—</span>
                      )}
                    </td>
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

      {selectedRaw != null ? (
        <JsonModal
          title="Detalle de payload"
          value={selectedRaw}
          onClose={() => setSelectedRaw(null)}
        />
      ) : null}
    </section>
  );
};

