import { useState, useEffect } from "react";

// Componentes compartidos por las pantallas administrativas.
// Si Melany o Cadena ya tienen equivalentes (tarjetas, badges, tablas),
// reemplaza estos por los del proyecto para mantener una apariencia uniforme.

const PATHS = {
  chart: '<path d="M18 20V10M12 20V4M6 20v-6"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="M21 21l-4.3-4.3"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
};

export function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: PATHS[name] }}
    />
  );
}

const BADGE_TONES = {
  "sin leer": "yellow",
  respondida: "green",
  "leída": "cyan",
  activo: "green",
  inactivo: "gray",
  aprendiz: "cyan",
  instructor: "blue",
  coordinador: "purple",
};

export function Badge({ children, tone }) {
  const t = tone || BADGE_TONES[String(children).toLowerCase()] || "gray";
  return <span className={`badge badge-${t}`}>{children}</span>;
}

export function StatCard({ icon, tone, value, label }) {
  return (
    <div className="card stat">
      <span className={`adm-stat-icon tone-${tone}`}>
        <Icon name={icon} />
      </span>
      <strong className="stat-value">{value}</strong>
      <span className="stat-label">{label}</span>
    </div>
  );
}

export function BarList({ title, items }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="card">
      <h2 className="card-title">{title}</h2>
      <ul className="bars">
        {items.map((i) => (
          <li key={i.label}>
            <span className="bar-label">{i.label}</span>
            <span className="bar-track">
              <span className="bar-fill" style={{ width: `${(i.value / max) * 100}%` }} />
            </span>
            <span className="bar-value">{i.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Donut({ percent, caption }) {
  return (
    <div
      className="donut"
      style={{ background: `conic-gradient(var(--accent) 0 ${percent}%, var(--yellow) ${percent}% 100%)` }}
      role="img"
      aria-label={`${percent}% ${caption}`}
    >
      <div className="donut-hole">
        <strong>{percent}%</strong>
        <span>{caption}</span>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions, onBack }) {
  return (
    <header className="page-header">
      <div>
        {onBack && (
          <button className="link-back" onClick={onBack}>
            <Icon name="back" size={16} /> Volver
          </button>
        )}
        <h1>{title}</h1>
        {subtitle && <p className="adm-muted">{subtitle}</p>}
      </div>
      {actions && <div className="header-actions">{actions}</div>}
    </header>
  );
}

export function Field({ label, error, children, htmlFor }) {
  return (
    <div className={`adm-field ${error ? "has-error" : ""}`}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}

export function EmptyState({ title, text, action }) {
  return (
    <div className="card empty">
      <h2>{title}</h2>
      <p className="adm-muted">{text}</p>
      {action}
    </div>
  );
}

export function useAsync(fn, deps) {
  // Pequeño hook para cargar datos: { data, error, loading }
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    let vivo = true;
    setState({ data: null, error: null, loading: true });
    fn()
      .then((data) => vivo && setState({ data, error: null, loading: false }))
      .catch((e) => vivo && setState({ data: null, error: e.message, loading: false }));
    return () => {
      vivo = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}
