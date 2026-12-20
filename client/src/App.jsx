import { useCallback, useEffect, useMemo, useState } from "react";
import "./App.css";
import { apiRequest } from "./api.js";

const readinessItems = [
  ["codeReview", "Code review approved"],
  ["automatedTests", "Automated tests passing"],
  ["databaseBackup", "Database backup verified"],
  ["environmentConfig", "Environment configuration checked"],
  ["rollbackPlan", "Rollback plan confirmed"],
];
const environments = ["development", "staging", "production"];
const releaseStatuses = ["DRAFT", "READY", "DEPLOYED"];
const severities = ["Low", "Medium", "High", "Critical"];
const incidentStatuses = ["Open", "Investigating", "Resolved"];
const emptyDashboard = {
  totalReleases: 0,
  deployedReleases: 0,
  pendingReleases: 0,
  openIncidents: 0,
  criticalIncidents: 0,
  releaseSuccessRate: 0,
  incidentCountsBySeverity: {},
};

function formatDate(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value));
}

function StatusBadge({ children }) {
  return <span className={`badge badge-${String(children).toLowerCase()}`}>{children}</span>;
}

function Dialog({ title, onClose, error, children }) {
  return (
    <div className="dialog-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="dialog" role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialog-heading">
          <div><p className="eyebrow">SHIPPING WORKFLOW</p><h2>{title}</h2></div>
          <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose}>×</button>
        </div>
        {error && <div className="dialog-error" role="alert">{error}</div>}
        {children}
      </section>
    </div>
  );
}

function ReleaseForm({ release, onSave, onCancel, busy }) {
  const [form, setForm] = useState({
    projectName: release?.projectName ?? "",
    version: release?.version ?? "",
    environment: release?.environment ?? "development",
    description: release?.description ?? "",
  });
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  return (
    <form className="form-grid" onSubmit={(event) => {
      event.preventDefault();
      onSave(form);
    }}>
      <label>Project name<input required value={form.projectName} onChange={update("projectName")} placeholder="e.g. Payments API" /></label>
      <label>Version<input required value={form.version} onChange={update("version")} placeholder="e.g. v2.4.0" /></label>
      <label>Target environment<select value={form.environment} onChange={update("environment")}>
        {environments.map((environment) => <option key={environment} value={environment}>{environment}</option>)}
      </select></label>
      <label className="full-field">Release notes<textarea rows="3" value={form.description} onChange={update("description")} placeholder="What's changing in this release?" /></label>
      <div className="form-actions full-field"><button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : release ? "Save changes" : "Create release"}</button></div>
    </form>
  );
}

function IncidentForm({ incident, onSave, onCancel, busy }) {
  const [form, setForm] = useState({
    title: incident?.title ?? "",
    service: incident?.service ?? "",
    severity: incident?.severity ?? "Medium",
    status: incident?.status ?? "Open",
    description: incident?.description ?? "",
    rootCause: incident?.rootCause ?? "",
    resolution: incident?.resolution ?? "",
  });
  const update = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  return (
    <form className="form-grid" onSubmit={(event) => {
      event.preventDefault();
      onSave(form);
    }}>
      <label className="full-field">Incident title<input required value={form.title} onChange={update("title")} placeholder="Briefly describe the issue" /></label>
      <label>Service<input required value={form.service} onChange={update("service")} placeholder="e.g. api-gateway" /></label>
      <label>Severity<select value={form.severity} onChange={update("severity")}>{severities.map((severity) => <option key={severity}>{severity}</option>)}</select></label>
      {incident && <label>Status<select value={form.status} onChange={update("status")}>{incidentStatuses.map((status) => <option key={status}>{status}</option>)}</select></label>}
      <label className="full-field">Description<textarea rows="3" value={form.description} onChange={update("description")} /></label>
      {incident && <label className="full-field">Root cause<textarea rows="2" value={form.rootCause} onChange={update("rootCause")} /></label>}
      {incident && form.status === "Resolved" && <label className="full-field">Resolution (required)<textarea required rows="2" value={form.resolution} onChange={update("resolution")} placeholder="What fixed the incident?" /></label>}
      <div className="form-actions full-field"><button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : incident ? "Update incident" : "Report incident"}</button></div>
    </form>
  );
}

function App() {
  const [section, setSection] = useState("Overview");
  const [dashboard, setDashboard] = useState(emptyDashboard);
  const [releases, setReleases] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [releaseFilters, setReleaseFilters] = useState({ search: "", environment: "", status: "" });
  const [incidentFilters, setIncidentFilters] = useState({ severity: "", status: "" });
  const [dialog, setDialog] = useState(null);
  const [expandedRelease, setExpandedRelease] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    setLoadError("");
    try {
      const releaseQuery = new URLSearchParams();
      Object.entries(releaseFilters).forEach(([key, value]) => {
        if (value) releaseQuery.set(key, value);
      });
      const incidentQuery = new URLSearchParams();
      Object.entries(incidentFilters).forEach(([key, value]) => {
        if (value) incidentQuery.set(key, value);
      });
      const [metrics, releaseData, incidentData] = await Promise.all([
        apiRequest("/dashboard"),
        apiRequest(`/releases${releaseQuery.size ? `?${releaseQuery}` : ""}`),
        apiRequest(`/incidents${incidentQuery.size ? `?${incidentQuery}` : ""}`),
      ]);
      setDashboard(metrics);
      setReleases(releaseData.releases);
      setIncidents(incidentData.incidents);
    } catch (requestError) {
      setLoadError(requestError.message);
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [releaseFilters, incidentFilters]);

  useEffect(() => { refresh(); }, [refresh]);

  const perform = async (operation, successMessage) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await operation();
      setDialog(null);
      setNotice(successMessage);
      await refresh();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  };

  const saveRelease = (form) => perform(
    () => dialog.release
      ? apiRequest(`/releases/${dialog.release._id}`, { method: "PATCH", body: form })
      : apiRequest("/releases", { method: "POST", body: form }),
    dialog.release ? "Release details updated." : "Release created.",
  );

  const saveIncident = (form) => {
    const body = { ...form };
    if (!dialog.incident) {
      delete body.status;
      delete body.rootCause;
      delete body.resolution;
    }
    return perform(
      () => dialog.incident
        ? apiRequest(`/incidents/${dialog.incident._id}`, { method: "PATCH", body })
        : apiRequest("/incidents", { method: "POST", body }),
      dialog.incident ? "Incident updated." : "Incident reported.",
    );
  };

  const navigation = [
    { name: "Overview", icon: "◫" },
    { name: "Releases", icon: "⇧", count: dashboard.pendingReleases },
    { name: "Incidents", icon: "⚠", count: dashboard.openIncidents },
  ];
  const activity = useMemo(() => [
    ...releases.map((release) => ({ type: "Release", label: `${release.projectName} ${release.version}`, status: release.status, date: release.updatedAt ?? release.createdAt })),
    ...incidents.map((incident) => ({ type: "Incident", label: incident.title, status: incident.status, date: incident.reportedAt })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5), [releases, incidents]);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setSection("Overview"); }}>
          <span className="brand-mark">S</span><span>shipsafe<span className="brand-dot">.</span><small>RELEASE CONTROL</small></span>
        </a>
        <p className="nav-label">WORKSPACE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => <button key={item.name} className={section === item.name ? "nav-item active" : "nav-item"} onClick={() => setSection(item.name)}>
            <span className="nav-icon">{item.icon}</span><span>{item.name}</span>{item.count > 0 && <span className="nav-count">{item.count}</span>}
          </button>)}
        </nav>
        <div className="sidebar-bottom"><span className="status-light" />All systems operational<small>SHIPPING SAFELY · v1.0</small></div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">Workspace <span>/</span> <strong>{section}</strong></div>
          <div className="topbar-right"><span className="live-indicator"><i /> Live data</span><span className="avatar">SS</span></div>
        </header>
        <div className="page-content">
          <div className="page-heading">
            <div><p className="eyebrow">SHIPSAFE / OPERATIONS</p><h1>{section === "Overview" ? "Command center" : section}</h1><p className="page-subtitle">{section === "Overview" ? "A clear view of your deployment health and active incidents." : section === "Releases" ? "Prepare, validate, and safely ship your releases." : "Track and resolve service disruptions."}</p></div>
            <div className="heading-actions">
              {section !== "Incidents" && <button className="button button-quiet" onClick={() => setSection("Releases")}>Browse releases</button>}
              <button className="button button-primary" onClick={() => setDialog({ kind: section === "Incidents" ? "incident" : "release" })}><span>＋</span> {section === "Incidents" ? "Report incident" : "New release"}</button>
            </div>
          </div>

          {error && <div className="alert alert-error" role="alert"><span>!</span><div><strong>Couldn’t load that request</strong><p>{error}</p></div><button className="icon-button" onClick={() => setError("")} aria-label="Dismiss error">×</button></div>}
          {notice && <div className="alert alert-success" role="status"><span>✓</span>{notice}<button className="icon-button" onClick={() => setNotice("")} aria-label="Dismiss notification">×</button></div>}

          {(section === "Overview") && (loadError
            ? <ErrorState message={loadError} onRetry={refresh} />
            : <>
            <div className="metrics-grid">
              <MetricCard label="Total releases" value={dashboard.totalReleases} detail="Across all environments" icon="⇧" accent="blue" />
              <MetricCard label="Deployed" value={dashboard.deployedReleases} detail={`${Number(dashboard.releaseSuccessRate ?? 0).toFixed(0)}% release success rate`} icon="✓" accent="green" />
              <MetricCard label="Pending releases" value={dashboard.pendingReleases} detail="Awaiting deployment" icon="◷" accent="amber" />
              <MetricCard label="Open incidents" value={dashboard.openIncidents} detail={`${dashboard.criticalIncidents} critical`} icon="!" accent="red" />
            </div>
            <section className="panel severity-panel">
              <div className="section-title"><div><p className="eyebrow">INCIDENT RESPONSE</p><h2>Incidents by severity</h2></div><button className="text-button" onClick={() => setSection("Incidents")}>View incidents <span>→</span></button></div>
              <div className="severity-grid">{severities.map((severity) => <div className="severity-tile" key={severity}><span className={`severity-dot severity-${severity.toLowerCase()}`} />{severity}<strong>{dashboard.incidentCountsBySeverity?.[severity] ?? 0}</strong></div>)}</div>
            </section>
            <section className="panel activity-panel">
              <div className="section-title"><div><p className="eyebrow">RECENT ACTIVITY</p><h2>Latest operations</h2></div><span className="muted-label">Last 5 updates</span></div>
              {loading ? <LoadingRows /> : activity.length === 0 ? <EmptyState title="Nothing happening yet" message="Create a release or report an incident to see activity here." /> : <div className="activity-list">{activity.map((item, index) => <div className="activity-row" key={`${item.type}-${item.label}-${index}`}><span className={`activity-icon ${item.type === "Release" ? "activity-release" : "activity-incident"}`}>{item.type === "Release" ? "⇧" : "!"}</span><div className="activity-copy"><strong>{item.label}</strong><span>{item.type} · {formatDate(item.date)}</span></div><StatusBadge>{item.status}</StatusBadge></div>)}</div>}
            </section>
            <div className="split-panels">
              <section className="panel"><div className="section-title"><div><p className="eyebrow">RELEASE PIPELINE</p><h2>Recent releases</h2></div><button className="text-button" onClick={() => setSection("Releases")}>View all →</button></div>
                {loading ? <LoadingRows /> : releases.length === 0 ? <EmptyState title="No releases yet" message="Start with a release to track readiness." /> : releases.slice(0, 4).map((release) => <div className="compact-row" key={release._id}><div><strong>{release.projectName}</strong><span>{release.version} · {release.environment}</span></div><StatusBadge>{release.status}</StatusBadge></div>)}
              </section>
              <section className="panel"><div className="section-title"><div><p className="eyebrow">INCIDENT RESPONSE</p><h2>Recent incidents</h2></div><button className="text-button" onClick={() => setSection("Incidents")}>View all →</button></div>
                {loading ? <LoadingRows /> : incidents.length === 0 ? <EmptyState title="No incidents reported" message="Your services are quiet. Nice work." /> : incidents.slice(0, 4).map((incident) => <div className="compact-row" key={incident._id}><div><strong>{incident.title}</strong><span>{incident.service} · {incident.severity}</span></div><StatusBadge>{incident.status}</StatusBadge></div>)}
              </section>
            </div>
          </>)}

          {section === "Releases" && (loadError ? <ErrorState message={loadError} onRetry={refresh} /> : <section className="panel data-panel">
            <div className="section-title"><div><p className="eyebrow">RELEASE PIPELINE</p><h2>All releases <span className="title-count">{releases.length}</span></h2></div><button className="button button-primary" onClick={() => setDialog({ kind: "release" })}>＋ New release</button></div>
            <div className="filters">
              <label className="search-field"><span>⌕</span><input aria-label="Search releases" placeholder="Search project or version…" value={releaseFilters.search} onChange={(event) => setReleaseFilters((f) => ({ ...f, search: event.target.value }))} /></label>
              <select aria-label="Filter by environment" value={releaseFilters.environment} onChange={(event) => setReleaseFilters((f) => ({ ...f, environment: event.target.value }))}><option value="">All environments</option>{environments.map((environment) => <option key={environment}>{environment}</option>)}</select>
              <select aria-label="Filter by release status" value={releaseFilters.status} onChange={(event) => setReleaseFilters((f) => ({ ...f, status: event.target.value }))}><option value="">All statuses</option>{releaseStatuses.map((status) => <option key={status}>{status}</option>)}</select>
            </div>
            {loading ? <LoadingRows /> : releases.length === 0 ? <EmptyState title="No matching releases" message={releaseFilters.search || releaseFilters.environment || releaseFilters.status ? "Try changing the search or filters." : "Create your first release and start its readiness checks."} action={!releaseFilters.search && !releaseFilters.environment && !releaseFilters.status && <button className="button button-primary" onClick={() => setDialog({ kind: "release" })}>Create release</button>} /> :
              <div className="release-list">{releases.map((release) => {
                const checks = readinessItems.filter(([key]) => release.readinessChecks?.[key]).length;
                const expanded = expandedRelease === release._id;
                return <article className="release-card" key={release._id}>
                  <div className="release-main">
                    <span className="release-mark">⇧</span>
                    <div className="release-info"><div className="release-name"><h3>{release.projectName}</h3><span className="version-tag">{release.version}</span></div><p>{release.environment} environment <span>·</span> Updated {formatDate(release.updatedAt ?? release.createdAt)}</p>{release.description && <p className="release-description">{release.description}</p>}</div>
                    <div className="release-state"><StatusBadge>{release.status}</StatusBadge><span className="check-progress">{checks}/5 checks</span></div>
                    <div className="release-actions"><button className="button button-quiet button-small" onClick={() => setDialog({ kind: "release", release })}>Edit</button><button className="button button-quiet button-small" onClick={() => setExpandedRelease(expanded ? "" : release._id)}>{expanded ? "Close checks" : "Readiness"}</button></div>
                  </div>
                  {expanded && <div className="readiness-box"><div className="readiness-heading"><div><h4>Deployment readiness</h4><p>Complete every mandatory check to enable simulated deployment.</p></div><span className={`readiness-count ${checks === 5 ? "complete" : ""}`}>{checks} / 5 passed</span></div>
                    <div className="checks-grid">{readinessItems.map(([key, label]) => <label className={`check-item ${release.readinessChecks?.[key] ? "checked" : ""}`} key={key}><input type="checkbox" checked={Boolean(release.readinessChecks?.[key])} disabled={busy || release.status === "DEPLOYED"} onChange={(event) => perform(() => apiRequest(`/releases/${release._id}/readiness`, { method: "PATCH", body: { readinessChecks: { [key]: event.target.checked } } }), "Readiness check updated.")} /><span className="check-box">{release.readinessChecks?.[key] ? "✓" : ""}</span>{label}</label>)}</div>
                    <div className="readiness-footer"><span>{release.status === "DEPLOYED" ? `Deployed ${formatDate(release.deployedAt)}` : checks === 5 ? "All checks passed. Ready to ship." : "Deployment is locked until all checks pass."}</span><button className="button button-deploy" disabled={busy || checks !== 5 || release.status === "DEPLOYED"} onClick={() => setDialog({ kind: "deploy", release })}>⇧ {release.status === "DEPLOYED" ? "Already deployed" : "Simulate deployment"}</button></div>
                  </div>}
                </article>;
              })}</div>}
          </section>)}

          {section === "Incidents" && (loadError ? <ErrorState message={loadError} onRetry={refresh} /> : <section className="panel data-panel">
            <div className="section-title"><div><p className="eyebrow">INCIDENT RESPONSE</p><h2>Incident log <span className="title-count">{incidents.length}</span></h2></div><button className="button button-primary" onClick={() => setDialog({ kind: "incident" })}>＋ Report incident</button></div>
            <div className="filters incident-filters"><select aria-label="Filter incidents by severity" value={incidentFilters.severity} onChange={(event) => setIncidentFilters((f) => ({ ...f, severity: event.target.value }))}><option value="">All severities</option>{severities.map((severity) => <option key={severity}>{severity}</option>)}</select><select aria-label="Filter incidents by status" value={incidentFilters.status} onChange={(event) => setIncidentFilters((f) => ({ ...f, status: event.target.value }))}><option value="">All statuses</option>{incidentStatuses.map((status) => <option key={status}>{status}</option>)}</select></div>
            {loading ? <LoadingRows /> : incidents.length === 0 ? <EmptyState title="No matching incidents" message={incidentFilters.severity || incidentFilters.status ? "Try changing the filters." : "No incidents have been reported. Keep up the good work."} action={!incidentFilters.severity && !incidentFilters.status && <button className="button button-primary" onClick={() => setDialog({ kind: "incident" })}>Report incident</button>} /> :
              <div className="incident-list">{incidents.map((incident) => <article className="incident-card" key={incident._id}><span className={`incident-severity-line severity-${incident.severity.toLowerCase()}`} /><div className="incident-content"><div className="incident-top"><div><h3>{incident.title}</h3><p>{incident.service} <span>·</span> Reported {formatDate(incident.reportedAt)}</p></div><div className="incident-badges"><span className={`severity-label severity-text-${incident.severity.toLowerCase()}`}>{incident.severity}</span><StatusBadge>{incident.status}</StatusBadge></div></div>{incident.description && <p className="incident-description">{incident.description}</p>}{incident.resolution && incident.status === "Resolved" && <p className="resolution-note"><strong>Resolution:</strong> {incident.resolution}</p>}<div className="incident-footer">{incident.rootCause && <span>Root cause: {incident.rootCause}</span>}<button className="button button-quiet button-small" onClick={() => setDialog({ kind: "incident", incident })}>Update incident</button></div></div></article>)}</div>}
          </section>)}
          <footer className="page-footer"><span>ShipSafe <span className="brand-dot">·</span> Release with confidence</span><span>API-connected operations</span></footer>
        </div>
      </main>

      {dialog?.kind === "release" && <Dialog title={dialog.release ? "Edit release" : "Create a release"} error={error} onClose={() => setDialog(null)}><ReleaseForm release={dialog.release} busy={busy} onCancel={() => setDialog(null)} onSave={saveRelease} /></Dialog>}
      {dialog?.kind === "incident" && <Dialog title={dialog.incident ? "Update incident" : "Report an incident"} error={error} onClose={() => setDialog(null)}><IncidentForm incident={dialog.incident} busy={busy} onCancel={() => setDialog(null)} onSave={saveIncident} /></Dialog>}
      {dialog?.kind === "deploy" && <Dialog title="Simulate deployment" error={error} onClose={() => setDialog(null)}><DeploymentForm release={dialog.release} busy={busy} onCancel={() => setDialog(null)} onDeploy={(notes) => perform(() => apiRequest(`/releases/${dialog.release._id}/deploy`, { method: "POST", body: { deploymentNotes: notes } }), "Deployment simulated successfully.")} /></Dialog>}
    </div>
  );
}

function MetricCard({ label, value, detail, icon, accent }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className={`metric-icon metric-${accent}`}>{icon}</span></div><strong className="metric-value">{value}</strong><span className="metric-detail">{detail}</span></article>;
}

function EmptyState({ title, message, action }) {
  return <div className="empty-state"><span className="empty-icon">◌</span><h3>{title}</h3><p>{message}</p>{action}</div>;
}

function ErrorState({ message, onRetry }) {
  return <div className="panel"><EmptyState title="Operations data unavailable" message={message} action={<button className="button button-quiet" onClick={onRetry}>Retry</button>} /></div>;
}

function LoadingRows() {
  return <div className="loading-list" aria-label="Loading"><span /><span /><span /></div>;
}

function DeploymentForm({ release, onDeploy, onCancel, busy }) {
  const [notes, setNotes] = useState("");
  const passed = readinessItems.filter(([key]) => release.readinessChecks?.[key]).length;
  return <form className="deploy-form" onSubmit={(event) => { event.preventDefault(); onDeploy(notes); }}>
    <div className="deploy-summary"><span className="deploy-check">✓</span><div><strong>{release.projectName} {release.version}</strong><p>{release.environment} · all {passed} readiness checks passed</p></div></div>
    <label>Deployment notes (optional)<textarea rows="3" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Add a note about this deployment…" /></label>
    <p className="simulation-note">This records a simulated deployment only. No cloud environment will be changed.</p>
    <div className="form-actions"><button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button><button className="button button-primary" disabled={busy}>{busy ? "Deploying…" : "Confirm simulation"}</button></div>
  </form>;
}

export default App;
