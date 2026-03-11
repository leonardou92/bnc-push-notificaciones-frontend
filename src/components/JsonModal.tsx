type Props = {
  title: string;
  value: unknown;
  onClose: () => void;
};

export const JsonModal = ({ title, value, onClose }: Props) => {
  const formatted =
    typeof value === 'string'
      ? value
      : JSON.stringify(value, null, 2);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal">
        <header className="modal-header">
          <h3 className="modal-title">{title}</h3>
          <button
            type="button"
            className="btn btn-ghost btn-icon"
            aria-label="Cerrar"
            onClick={onClose}
          >
            ✕
          </button>
        </header>
        <div className="modal-body">
          <pre className="json-view">{formatted}</pre>
        </div>
        <footer className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            Cerrar
          </button>
        </footer>
      </div>
    </div>
  );
};

