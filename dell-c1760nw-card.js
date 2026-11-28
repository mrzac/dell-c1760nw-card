/* Dell C1760nw Lovelace Card — standalone Home Assistant custom card.
 * Native HA theme, visual editor, SNMP alerts, toner gauges and counters.
 * No external runtime dependencies.
 */
(() => {
  "use strict";

  const VERSION = "1.3.0";

  const DEFAULTS = {
    title: "Dell C1760nw",
    low_level: 15,
    show_alerts: true,
    show_toners: true,
    show_counters: true,
    show_device: true,
    show_refresh: true,
    entities: {
      status: "sensor.dell_c1760nw_statut",
      alert: "sensor.dell_c1760nw_alerte_actuelle",
      alert_code: "sensor.dell_c1760nw_code_d_erreur",
      toner_black: "sensor.dell_c1760nw_toner_noir",
      toner_cyan: "sensor.dell_c1760nw_toner_cyan",
      toner_magenta: "sensor.dell_c1760nw_toner_magenta",
      toner_yellow: "sensor.dell_c1760nw_toner_jaune",
      toner_status_black: "sensor.dell_c1760nw_etat_toner_noir",
      toner_status_cyan: "sensor.dell_c1760nw_etat_toner_cyan",
      toner_status_magenta: "sensor.dell_c1760nw_etat_toner_magenta",
      toner_status_yellow: "sensor.dell_c1760nw_etat_toner_jaune",
      pages_total: "sensor.dell_c1760nw_compteur_de_pages_total",
      pages_mono: "sensor.dell_c1760nw_pages_noir_blanc",
      pages_color: "sensor.dell_c1760nw_pages_couleur",
      jam: "binary_sensor.dell_c1760nw_bourrage_papier",
      cover: "binary_sensor.dell_c1760nw_capot_ouvert",
      paper_empty: "binary_sensor.dell_c1760nw_bac_a_papier_vide",
      waste_toner: "binary_sensor.dell_c1760nw_bac_recepteur_toner_plein",
      ip: "sensor.dell_c1760nw_adresse_ip",
      firmware: "sensor.dell_c1760nw_version_firmware",
      serial: "sensor.dell_c1760nw_numero_de_serie",
      refresh: "button.dell_c1760nw_rafraichir_l_etat"
    }
  };

  // [configKey, label, domain, group]
  const ENTITY_FIELDS = [
    ["status", "Statut de l'imprimante", "sensor", "status"],
    ["alert", "Alerte actuelle", "sensor", "status"],
    ["alert_code", "Code d'erreur", "sensor", "status"],
    ["jam", "Bourrage papier", "binary_sensor", "status"],
    ["cover", "Capot ouvert", "binary_sensor", "status"],
    ["paper_empty", "Bac à papier vide", "binary_sensor", "status"],
    ["waste_toner", "Bac récepteur toner plein", "binary_sensor", "status"],
    ["toner_black", "Toner noir (%)", "sensor", "toners"],
    ["toner_cyan", "Toner cyan (%)", "sensor", "toners"],
    ["toner_magenta", "Toner magenta (%)", "sensor", "toners"],
    ["toner_yellow", "Toner jaune (%)", "sensor", "toners"],
    ["toner_status_black", "État toner noir (texte)", "sensor", "toners"],
    ["toner_status_cyan", "État toner cyan (texte)", "sensor", "toners"],
    ["toner_status_magenta", "État toner magenta (texte)", "sensor", "toners"],
    ["toner_status_yellow", "État toner jaune (texte)", "sensor", "toners"],
    ["pages_total", "Compteur de pages total", "sensor", "counters"],
    ["pages_mono", "Pages noir et blanc", "sensor", "counters"],
    ["pages_color", "Pages couleur", "sensor", "counters"],
    ["ip", "Adresse IP", "sensor", "device"],
    ["firmware", "Version firmware", "sensor", "device"],
    ["serial", "Numéro de série", "sensor", "device"],
    ["refresh", "Bouton de rafraîchissement", "button", "device"]
  ];

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, ch =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  const unavailable = (s) => !s || ["unknown", "unavailable", "", "none"].includes(String(s.state).toLowerCase());
  const valid = (s) => !unavailable(s);
  const active = (s) => !!s && ["on", "true", "1", "problem", "open"].includes(String(s.state).toLowerCase());
  const noAlertText = (s) => !s || /^(aucune|aucun|none|no alert|ok|0)$/i.test(String(s).trim());

  const ipHref = (value) => {
    const raw = String(value ?? "").trim();
    if (!raw) return "";
    if (/^https?:\/\//i.test(raw)) return raw;
    if (/^(?:\[[0-9a-f:]+\]|[a-z0-9.-]+)(?::\d{1,5})?$/i.test(raw)) return `http://${raw}`;
    return "";
  };

  const fieldsByGroup = (group) => ENTITY_FIELDS
    .filter(([, , , g]) => g === group)
    .map(([name, , domain]) => ({
      name: `entity_${name}`,
      selector: { entity: { domain } }
    }));

  const EDITOR_SCHEMA = [
    { name: "title", selector: { text: {} } },
    { name: "low_level", selector: { number: { min: 1, max: 50, step: 1, mode: "box", unit_of_measurement: "%" } } },
    {
      type: "expandable",
      title: "Options d'affichage",
      icon: "mdi:eye-outline",
      expanded: true,
      schema: [
        { name: "show_toners", selector: { boolean: {} } },
        { name: "show_alerts", selector: { boolean: {} } },
        { name: "show_counters", selector: { boolean: {} } },
        { name: "show_device", selector: { boolean: {} } },
        { name: "show_refresh", selector: { boolean: {} } }
      ]
    },
    {
      type: "expandable",
      title: "Entités — Statut et alertes",
      icon: "mdi:shield-alert-outline",
      schema: fieldsByGroup("status")
    },
    {
      type: "expandable",
      title: "Entités — Toners",
      icon: "mdi:water-outline",
      schema: fieldsByGroup("toners")
    },
    {
      type: "expandable",
      title: "Entités — Compteurs",
      icon: "mdi:counter",
      schema: fieldsByGroup("counters")
    },
    {
      type: "expandable",
      title: "Entités — Appareil et actualisation",
      icon: "mdi:printer-settings",
      schema: fieldsByGroup("device")
    }
  ];

  const EDITOR_LABELS = {
    title: "Titre de la carte",
    low_level: "Seuil d'alerte toner (%)",
    show_alerts: "Afficher les alertes et défauts",
    show_toners: "Afficher les niveaux de toner",
    show_counters: "Afficher les compteurs de pages",
    show_device: "Afficher les informations de l'appareil",
    show_refresh: "Afficher le bouton d'actualisation"
  };
  for (const [key, label] of ENTITY_FIELDS) EDITOR_LABELS[`entity_${key}`] = label;

  const CARD_STYLES = `
    :host {
      display: block;
      container-type: inline-size;
      container-name: dell-card;
      color: var(--primary-text-color);
      font-family: var(--ha-font-family-body, var(--primary-font-family, Roboto, Arial, sans-serif));
      --surface-bg: color-mix(in srgb, var(--primary-text-color) 4%, transparent);
      --surface-bg-hover: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
      --surface-border: color-mix(in srgb, var(--divider-color, rgba(127, 127, 127, .25)) 75%, transparent);
      --state-ok: var(--success-color, #299d69);
      --state-warn: var(--warning-color, #d99b27);
      --state-bad: var(--error-color, #db4437);
      --state-info: var(--info-color, var(--primary-color));
    }
    * { box-sizing: border-box; }
    ha-card {
      overflow: hidden;
      color: var(--primary-text-color);
      background: var(--ha-card-background, var(--card-background-color));
      border: 1px solid var(--ha-card-border-color, var(--divider-color));
      border-radius: var(--ha-card-border-radius, 12px);
      box-shadow: var(--ha-card-box-shadow, none);
    }
    button {
      font: inherit;
      color: inherit;
      margin: 0;
    }

    /* Header */
    .header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 16px 16px 14px;
      border-bottom: 1px solid var(--surface-border);
    }
    .printer-icon {
      width: 42px;
      height: 42px;
      display: grid;
      place-items: center;
      border-radius: 12px;
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      color: var(--primary-color);
      flex: none;
    }
    .printer-icon ha-icon { --mdc-icon-size: 24px; }
    .header-title {
      flex: 1;
      min-width: 0;
    }
    .heading {
      font-size: 1.02rem;
      font-weight: 700;
      line-height: 1.25;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .subtitle {
      font-size: .78rem;
      color: var(--secondary-text-color);
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .header-state {
      margin-left: auto;
      flex: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 10px;
      border: 1px solid transparent;
      border-radius: 999px;
      background: var(--surface-bg);
      font-size: .74rem;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease;
    }
    .header-state:hover { background: var(--surface-bg-hover); }
    .header-state .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--secondary-text-color);
      flex: none;
    }
    .header-state.ok {
      background: color-mix(in srgb, var(--state-ok) 13%, transparent);
      color: var(--state-ok);
    }
    .header-state.ok .dot { background: var(--state-ok); }
    .header-state.warning {
      background: color-mix(in srgb, var(--state-warn) 16%, transparent);
      color: var(--state-warn);
    }
    .header-state.warning .dot { background: var(--state-warn); }
    .header-state.bad {
      background: color-mix(in srgb, var(--state-bad) 14%, transparent);
      color: var(--state-bad);
    }
    .header-state.bad .dot { background: var(--state-bad); }
    .header-state.printing {
      background: color-mix(in srgb, var(--state-info) 14%, transparent);
      color: var(--state-info);
    }
    .header-state.printing .dot { background: var(--state-info); }

    /* Status banner (shown when actionable / printing / non-idle) */
    .status-wrap { padding: 14px 16px 0; }
    .status {
      width: 100%;
      display: flex;
      align-items: center;
      gap: 11px;
      padding: 11px 12px;
      border: 1px solid var(--surface-border);
      border-radius: 12px;
      background: var(--surface-bg);
      text-align: left;
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease;
    }
    .status:hover { background: var(--surface-bg-hover); }
    .status-icon {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      border-radius: 10px;
      background: color-mix(in srgb, var(--state-ok) 16%, transparent);
      color: var(--state-ok);
      flex: none;
    }
    .status-icon ha-icon { --mdc-icon-size: 21px; }
    .status-main { min-width: 0; flex: 1; }
    .status-main .status-title { display: block; font-size: .9rem; font-weight: 600; }
    .status-main .status-desc {
      display: block;
      color: var(--secondary-text-color);
      font-size: .76rem;
      margin-top: 2px;
      overflow-wrap: anywhere;
    }
    .status.warning {
      border-color: color-mix(in srgb, var(--state-warn) 45%, transparent);
      background: color-mix(in srgb, var(--state-warn) 10%, transparent);
    }
    .status.warning .status-icon {
      background: color-mix(in srgb, var(--state-warn) 20%, transparent);
      color: var(--state-warn);
    }
    .status.bad {
      border-color: color-mix(in srgb, var(--state-bad) 50%, transparent);
      background: color-mix(in srgb, var(--state-bad) 10%, transparent);
    }
    .status.bad .status-icon {
      background: color-mix(in srgb, var(--state-bad) 20%, transparent);
      color: var(--state-bad);
    }
    .status.printing {
      border-color: color-mix(in srgb, var(--state-info) 40%, transparent);
      background: color-mix(in srgb, var(--state-info) 9%, transparent);
    }
    .status.printing .status-icon {
      background: color-mix(in srgb, var(--state-info) 18%, transparent);
      color: var(--state-info);
    }
    .status.off .status-icon,
    .status.neutral .status-icon,
    .status.sleep .status-icon {
      background: var(--surface-bg-hover);
      color: var(--secondary-text-color);
    }

    /* Sections */
    .section { padding: 15px 16px 0; }
    .section-heading {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 0 10px;
      font-size: .82rem;
      font-weight: 700;
    }
    .section-heading ha-icon {
      color: var(--state-icon-color, var(--primary-color));
      --mdc-icon-size: 18px;
    }
    .heading-spacer { flex: 1; }
    .section-meta {
      font-size: .73rem;
      font-weight: 500;
      color: var(--secondary-text-color);
    }

    /* Toners */
    .toner-grid {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 8px;
    }
    .toner {
      display: flex;
      min-width: 0;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      padding: 10px 4px 9px;
      border: 1px solid var(--surface-border);
      border-radius: 12px;
      background: var(--surface-bg);
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease, transform .15s ease;
    }
    .toner:hover {
      background: var(--surface-bg-hover);
      border-color: color-mix(in srgb, var(--primary-color) 40%, var(--surface-border));
    }
    .toner.low {
      border-color: color-mix(in srgb, var(--state-warn) 55%, transparent);
      background: color-mix(in srgb, var(--state-warn) 8%, transparent);
    }
    .tank {
      position: relative;
      height: 62px;
      width: 26px;
      display: flex;
      align-items: flex-end;
      overflow: hidden;
      border-radius: 7px;
      background: color-mix(in srgb, var(--primary-text-color) 11%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--primary-text-color) 10%, transparent);
    }
    .tank-fill {
      display: block;
      width: 100%;
      border-radius: 2px 2px 6px 6px;
      transition: height .35s ease;
      box-shadow: inset 0 1px 0 rgba(255, 255, 255, .28);
    }
    .tank-threshold {
      position: absolute;
      left: 0;
      right: 0;
      height: 1px;
      border-top: 1px dashed color-mix(in srgb, var(--primary-text-color) 35%, transparent);
      pointer-events: none;
    }
    .toner-pct {
      font-size: .88rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    .toner-name {
      font-size: .74rem;
      color: var(--secondary-text-color);
    }
    .toner-flag {
      font-size: .68rem;
      font-weight: 700;
      color: var(--state-warn);
      text-transform: uppercase;
      letter-spacing: .02em;
    }
    .toner-sub {
      max-width: 100%;
      font-size: .7rem;
      color: var(--secondary-text-color);
      overflow-wrap: anywhere;
    }

    /* Alerts */
    .alert-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 7px;
      margin-bottom: 7px;
    }
    .alert-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 10px;
      border: 1px solid var(--surface-border);
      border-radius: 999px;
      background: var(--surface-bg);
      font-size: .74rem;
      font-weight: 600;
      text-align: left;
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease;
    }
    .alert-badge ha-icon { --mdc-icon-size: 15px; flex: none; }
    .alert-badge.danger {
      border-color: color-mix(in srgb, var(--state-bad) 50%, transparent);
      background: color-mix(in srgb, var(--state-bad) 11%, transparent);
      color: var(--state-bad);
    }
    .alert-badge.danger:hover {
      background: color-mix(in srgb, var(--state-bad) 18%, transparent);
    }
    .alert-badge.warning-badge {
      border-color: color-mix(in srgb, var(--state-warn) 50%, transparent);
      background: color-mix(in srgb, var(--state-warn) 12%, transparent);
      color: var(--state-warn);
    }
    .alert-badge.warning-badge:hover {
      background: color-mix(in srgb, var(--state-warn) 19%, transparent);
    }
    .all-clear {
      display: flex;
      align-items: center;
      gap: 8px;
      color: var(--state-ok);
      font-size: .78rem;
      font-weight: 500;
      padding: 8px 10px;
      border-radius: 10px;
      background: color-mix(in srgb, var(--state-ok) 10%, transparent);
    }
    .all-clear ha-icon { --mdc-icon-size: 18px; flex: none; }
    .message-row {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 0 0 6px;
      padding: 9px 11px;
      border: 1px solid var(--surface-border);
      border-radius: 10px;
      background: var(--surface-bg);
      text-align: left;
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease;
    }
    .message-row:hover { background: var(--surface-bg-hover); }
    .message-row span { flex: 1; font-size: .78rem; color: var(--secondary-text-color); }
    .message-row .msg-val { font-size: .78rem; font-weight: 600; text-align: right; overflow-wrap: anywhere; }
    .message-row .code { font-family: monospace; color: var(--state-warn); }

    /* Counters */
    .counter-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    }
    .counter {
      display: flex;
      min-width: 0;
      flex-direction: column;
      align-items: flex-start;
      gap: 4px;
      padding: 10px 11px;
      border: 1px solid var(--surface-border);
      border-radius: 12px;
      background: var(--surface-bg);
      text-align: left;
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease;
    }
    .counter:hover {
      background: var(--surface-bg-hover);
      border-color: color-mix(in srgb, var(--primary-color) 40%, var(--surface-border));
    }
    .counter ha-icon { --mdc-icon-size: 18px; color: var(--primary-color); }
    .counter-val {
      font-size: 1.02rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      line-height: 1.2;
    }
    .counter-label {
      font-size: .73rem;
      color: var(--secondary-text-color);
      line-height: 1.25;
    }

    /* Device details */
    .device-section {
      margin: 15px 16px 0;
      padding: 0 12px;
      border: 1px solid var(--surface-border);
      border-radius: 12px;
      background: var(--surface-bg);
    }
    .details-toggle {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 11px 0;
      border: 0;
      background: none;
      text-align: left;
      font-size: .8rem;
      font-weight: 600;
      cursor: pointer;
    }
    .details-toggle:hover { color: var(--primary-color); }
    .details-toggle span { display: flex; align-items: center; gap: 8px; }
    .details-toggle ha-icon { --mdc-icon-size: 18px; color: var(--primary-color); }
    .details-toggle .chevron {
      color: var(--secondary-text-color);
      transition: transform .18s ease;
    }
    .details-toggle .chevron.expanded { transform: rotate(180deg); }
    .device-details { padding: 0 0 12px; }
    .device-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 12px;
    }
    .device-item {
      display: flex;
      min-width: 0;
      flex-direction: column;
      align-items: flex-start;
      gap: 2px;
      padding: 2px 0;
    }
    .device-item span,
    .compact-ip span { font-size: .73rem; color: var(--secondary-text-color); }
    .device-item .device-val { font-size: .78rem; font-weight: 600; overflow-wrap: anywhere; }
    .ip-link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      max-width: 100%;
      color: var(--primary-color);
      font-size: .78rem;
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 2px;
      overflow-wrap: anywhere;
    }
    .ip-link ha-icon { --mdc-icon-size: 14px; flex: none; }

    /* Compact unavailable state */
    .compact-state {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 14px 16px 0;
      padding: 13px;
      border: 1px solid var(--surface-border);
      border-radius: 12px;
      background: var(--surface-bg);
    }
    .compact-icon {
      width: 40px;
      height: 40px;
      display: grid;
      place-items: center;
      flex: none;
      border-radius: 11px;
      background: var(--surface-bg-hover);
      color: var(--secondary-text-color);
    }
    .compact-icon ha-icon { --mdc-icon-size: 22px; }
    .compact-copy { display: flex; min-width: 0; flex-direction: column; gap: 3px; }
    .compact-copy .compact-title { font-size: .86rem; font-weight: 600; }
    .compact-copy span { font-size: .75rem; color: var(--secondary-text-color); line-height: 1.4; }
    .compact-ip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin: 10px 16px 0;
      padding: 0 2px 2px;
    }
    .empty { padding: 8px 2px; color: var(--secondary-text-color); font-size: .78rem; }

    /* Footer */
    .footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-top: 14px;
      padding: 12px 16px 14px;
      border-top: 1px solid var(--surface-border);
    }
    .footer-note { font-size: .74rem; color: var(--secondary-text-color); }
    .refresh {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 7px 11px;
      border: 1px solid var(--surface-border);
      border-radius: 9px;
      background: var(--surface-bg);
      color: var(--primary-color);
      font-size: .76rem;
      font-weight: 600;
      cursor: pointer;
      transition: background .15s ease, border-color .15s ease, opacity .15s ease;
    }
    .refresh:hover:not(:disabled) {
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      border-color: color-mix(in srgb, var(--primary-color) 40%, transparent);
    }
    .refresh:disabled {
      opacity: .5;
      cursor: not-allowed;
    }
    .refresh ha-icon { --mdc-icon-size: 16px; }
    .refresh.spinning ha-icon { animation: dell-spin .8s linear infinite; }
    @keyframes dell-spin { to { transform: rotate(360deg); } }

    /* Container-query responsive rules (works in multi-column & Sections dashboards) */
    @container dell-card (max-width: 360px) {
      .header { padding: 13px 12px; gap: 9px; }
      .header-state { font-size: .7rem; padding: 5px 8px; }
      .status-wrap { padding: 12px 12px 0; }
      .section { padding: 13px 12px 0; }
      .device-section, .compact-state { margin: 13px 12px 0; }
      .compact-ip { margin: 9px 12px 0; }
      .footer { padding: 11px 12px 13px; }
      .toner-grid { gap: 5px; }
      .toner { padding: 8px 2px; }
      .counter-grid { gap: 5px; }
      .counter { padding: 8px; }
      .counter-val { font-size: .9rem; }
    }

    button:focus-visible,
    a:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    @media (prefers-reduced-motion: no-preference) {
      button:active:not(:disabled) { filter: brightness(.95); }
    }
    @media (prefers-reduced-motion: reduce) {
      .tank-fill,
      .details-toggle .chevron,
      .refresh.spinning ha-icon {
        transition: none;
        animation: none;
      }
    }
  `;

  class DellC1760nwCard extends HTMLElement {
    static getConfigElement() {
      return document.createElement("dell-c1760nw-card-editor");
    }
    static getStubConfig() {
      return {
        title: DEFAULTS.title,
        low_level: DEFAULTS.low_level,
        show_alerts: true,
        show_toners: true,
        show_counters: true,
        show_device: true,
        show_refresh: true
      };
    }

    setConfig(config) {
      if (!config || typeof config !== "object") {
        throw new Error("Configuration Dell C1760nw invalide.");
      }
      this._config = {
        ...DEFAULTS,
        ...config,
        entities: { ...DEFAULTS.entities, ...(config.entities || {}) }
      };
      this._lastSig = null;
      this._ensureRoot();
      this._render();
    }

    set hass(hass) {
      this._hass = hass;
      if (!this._config) return;
      const sig = this._stateSignature(hass);
      if (sig === this._lastSig) return;
      this._lastSig = sig;
      this._render();
    }

    getCardSize() {
      if (!this._config) return 6;
      if (this._isStatusUnavailable()) return 3;
      let size = 2; // header + footer
      if (this._config.show_toners !== false) size += 2;
      if (this._config.show_alerts !== false) size += 1;
      if (this._config.show_counters !== false) size += 1;
      if (this._config.show_device !== false) size += this._detailsOpen ? 2 : 1;
      return size;
    }

    getGridOptions() {
      const compact = this._isStatusUnavailable();
      return {
        columns: 12,
        min_columns: 6,
        rows: compact ? 3 : "auto",
        min_rows: 3
      };
    }

    disconnectedCallback() {
      if (this._refreshTimer) {
        clearTimeout(this._refreshTimer);
        this._refreshTimer = null;
      }
    }

    _ensureRoot() {
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" });
        const style = document.createElement("style");
        style.textContent = CARD_STYLES;
        this._card = document.createElement("ha-card");
        this.shadowRoot.append(style, this._card);
      }
      if (!this._eventsBound) {
        this._eventsBound = true;
        this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
      }
    }

    _onClick(ev) {
      const detailsToggle = ev.target.closest("[data-details-toggle]");
      if (detailsToggle) {
        this._detailsOpen = !this._detailsOpen;
        this._render();
        return;
      }
      const refresh = ev.target.closest("[data-refresh]");
      if (refresh && !refresh.disabled) {
        this._triggerRefresh();
        return;
      }
      const target = ev.target.closest("[data-entity]");
      if (target?.dataset.entity) {
        this.dispatchEvent(new CustomEvent("hass-more-info", {
          detail: { entityId: target.dataset.entity },
          bubbles: true,
          composed: true
        }));
      }
    }

    async _triggerRefresh() {
      const id = this._config?.entities?.refresh;
      if (!id || !valid(this._hass?.states?.[id]) || this._refreshing) return;
      this._refreshing = true;
      this._render();
      try {
        await this._hass.callService("button", "press", { entity_id: id });
      } catch (err) {
        console.warn("[dell-c1760nw-card] Échec du rafraîchissement :", err);
      } finally {
        if (this._refreshTimer) clearTimeout(this._refreshTimer);
        this._refreshTimer = setTimeout(() => {
          this._refreshing = false;
          this._refreshTimer = null;
          this._render();
        }, 700);
      }
    }

    _stateSignature(hass) {
      const entities = this._config?.entities || {};
      const lang = hass?.locale?.language || "";
      let sig = lang;
      for (const [key] of ENTITY_FIELDS) {
        const id = entities[key];
        if (!id) continue;
        const st = hass?.states?.[id];
        sig += `|${key}:${st ? `${st.state}@${st.last_updated}` : "missing"}`;
      }
      return sig;
    }

    _fmt(v) {
      const n = Number(v);
      const locale = this._hass?.locale?.language || navigator.language || "fr-FR";
      return Number.isFinite(n) ? n.toLocaleString(locale) : "—";
    }

    _state(key) {
      const id = this._config?.entities?.[key];
      return id ? this._hass?.states?.[id] : undefined;
    }

    _value(key) {
      const s = this._state(key);
      return valid(s) ? s.state : null;
    }

    _number(key) {
      const v = this._value(key);
      if (v === null) return null;
      const n = Number(v);
      return Number.isFinite(n) ? n : null;
    }

    _isStatusUnavailable() {
      const raw = String(this._state("status")?.state ?? "").toLowerCase();
      return raw === "unavailable";
    }

    _status() {
      const raw = String(this._value("status") ?? "").toLowerCase();
      if (/offline|disconnected|hors ligne|unavailable/.test(raw)) return ["Hors ligne", "off", "mdi:lan-disconnect"];
      if (/error|erreur|fault|jam|bourrage|attention/.test(raw)) return ["À vérifier", "bad", "mdi:alert-circle"];
      if (/print|impression|busy|processing/.test(raw)) return ["Impression en cours", "printing", "mdi:printer"];
      if (/sleep|veille|standby/.test(raw)) return ["En veille", "sleep", "mdi:power-sleep"];
      if (/ready|prêt|prete|idle|normal|ok/.test(raw)) return ["Prête", "ok", "mdi:printer-check"];
      return [this._value("status") || "État inconnu", "neutral", "mdi:printer"];
    }

    _render() {
      if (!this._config || !this._hass || !this._card) return;
      const c = this._config;
      const e = c.entities;
      const rawStatusState = String(this._state("status")?.state ?? "").toLowerCase();
      const statusUnavailable = rawStatusState === "unavailable";
      if (this._detailsOpen === undefined) this._detailsOpen = false;

      const alertDefs = [
        ["jam", "Bourrage papier", "mdi:alert-octagon"],
        ["cover", "Capot ouvert", "mdi:door-open"],
        ["paper_empty", "Bac à papier vide", "mdi:tray-alert"],
        ["waste_toner", "Bac récepteur toner plein", "mdi:delete-alert"]
      ];
      const binaryAvailable = alertDefs.filter(([key]) => valid(this._state(key)));
      const activeAlerts = alertDefs.filter(([key]) => active(this._state(key)));
      const alertText = this._value("alert");
      const hasAlertText = !noAlertText(alertText);
      const alertCode = this._value("alert_code");

      const toners = [
        ["toner_black", "Noir", "linear-gradient(180deg, #5d6775 0%, #2c333d 100%)", "toner_status_black"],
        ["toner_cyan", "Cyan", "linear-gradient(180deg, #19bce8 0%, #008eb8 100%)", "toner_status_cyan"],
        ["toner_magenta", "Magenta", "linear-gradient(180deg, #ee64a6 0%, #c8327a 100%)", "toner_status_magenta"],
        ["toner_yellow", "Jaune", "linear-gradient(180deg, #f2cd49 0%, #d4a418 100%)", "toner_status_yellow"]
      ].map(([key, label, fill, textKey]) => ({
        key, label, fill, textKey, value: this._number(key), text: this._value(textKey)
      })).filter(t => t.value !== null);

      const threshold = Math.max(1, Math.min(50, Number(c.low_level ?? 15)));
      const lowToners = toners.filter(t => t.value <= threshold);
      const hasAlert = activeAlerts.length > 0 || hasAlertText || lowToners.length > 0;

      let [statusLabel, statusClass, statusIcon] = this._status();
      if (hasAlert && statusClass === "ok") {
        statusLabel = "À surveiller";
        statusClass = "warning";
        statusIcon = "mdi:alert-circle-outline";
      }

      const pages = [
        ["pages_total", "Pages imprimées", "mdi:file-document-multiple-outline"],
        ["pages_mono", "Noir et blanc", "mdi:file-document-outline"],
        ["pages_color", "Couleur", "mdi:palette-outline"]
      ].map(([key, label, icon]) => ({ key, label, icon, value: this._number(key) }))
        .filter(x => x.value !== null);

      const info = [
        ["ip", "Adresse IP"],
        ["firmware", "Firmware"],
        ["serial", "N° de série"]
      ].map(([key, label]) => ({ key, label, value: this._value(key) }))
        .filter(x => x.value);

      const ipItem = info.find(item => item.key === "ip");
      const ipUrl = ipItem ? ipHref(ipItem.value) : "";

      const alertRows = activeAlerts.map(([key, label, icon]) => `
        <button type="button" class="alert-badge danger" data-entity="${esc(e[key])}">
          <ha-icon icon="${icon}" aria-hidden="true"></ha-icon><span>${label}</span>
        </button>`).join("");

      const alertSummary = hasAlertText ? `
        <button type="button" class="message-row" data-entity="${esc(e.alert)}">
          <span>Alerte imprimante</span><span class="msg-val">${esc(alertText)}</span>
        </button>` : "";

      const codeSummary = alertCode ? `
        <button type="button" class="message-row" data-entity="${esc(e.alert_code)}">
          <span>Code Dell</span><span class="msg-val code">${esc(alertCode)}</span>
        </button>` : "";

      const alertHtml = c.show_alerts === false ? "" : `
        <section class="section">
          <div class="section-heading">
            <ha-icon icon="mdi:shield-alert-outline" aria-hidden="true"></ha-icon>
            <span>Alertes et surveillance</span>
            <span class="heading-spacer"></span>
            <span class="section-meta">${hasAlert ? "Action requise" : "Tout est normal"}</span>
          </div>
          ${alertRows ? `<div class="alert-badges">${alertRows}</div>` : (binaryAvailable.length ? `
            <div class="all-clear"><ha-icon icon="mdi:check-circle-outline" aria-hidden="true"></ha-icon><span>Aucun défaut matériel détecté</span></div>` : `
            <div class="empty">Capteurs d'alerte non disponibles</div>`)}
          ${lowToners.length ? `<div class="alert-badges">${lowToners.map(t => `
            <button type="button" class="alert-badge warning-badge" data-entity="${esc(e[t.key])}">
              <ha-icon icon="mdi:water-alert" aria-hidden="true"></ha-icon>
              <span>Toner ${t.label} faible · ${this._fmt(t.value)} %</span>
            </button>`).join("")}</div>` : ""}
          ${alertSummary}${codeSummary}
        </section>`;

      const tonerHtml = c.show_toners === false ? "" : `
        <section class="section">
          <div class="section-heading">
            <ha-icon icon="mdi:water-outline" aria-hidden="true"></ha-icon>
            <span>Niveaux de toner</span>
            <span class="heading-spacer"></span>
            <span class="section-meta">${lowToners.length ? `${lowToners.length} faible(s)` : "Consommables"}</span>
          </div>
          ${toners.length ? `<div class="toner-grid">${toners.map(t => {
            const pct = Math.max(0, Math.min(100, t.value));
            return `
            <button type="button" class="toner ${t.value <= threshold ? "low" : ""}" data-entity="${esc(e[t.key])}" title="Détails toner ${t.label}" aria-label="Toner ${t.label} : ${this._fmt(t.value)} pour cent">
              <span class="tank" role="progressbar" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="Niveau toner ${t.label}">
                <span class="tank-fill" style="height:${pct}%;background:${t.fill}"></span>
                <span class="tank-threshold" style="bottom:${threshold}%" aria-hidden="true"></span>
              </span>
              <span class="toner-pct">${this._fmt(t.value)} %</span>
              <span class="toner-name">${t.label}</span>
              ${t.value <= threshold ? `<span class="toner-flag">${t.value <= 2 ? "À remplacer" : "Niveau bas"}</span>` : ""}
              ${t.text ? `<span class="toner-sub">${esc(t.text)}</span>` : ""}
            </button>`;
          }).join("")}</div>` : `<div class="empty">Aucune mesure de toner disponible</div>`}
        </section>`;

      const counterHtml = c.show_counters === false ? "" : `
        <section class="section">
          <div class="section-heading">
            <ha-icon icon="mdi:counter" aria-hidden="true"></ha-icon>
            <span>Compteurs</span>
          </div>
          ${pages.length ? `<div class="counter-grid">${pages.map(p => `
            <button type="button" class="counter" data-entity="${esc(e[p.key])}">
              <ha-icon icon="${p.icon}" aria-hidden="true"></ha-icon>
              <span class="counter-val">${this._fmt(p.value)}</span>
              <span class="counter-label">${p.label}</span>
            </button>`).join("")}</div>` : `<div class="empty">Compteurs indisponibles</div>`}
        </section>`;

      const deviceDetails = info.length ? `<div class="device-grid">${info.map(item => {
        if (item.key === "ip") {
          const href = ipHref(item.value);
          return `<div class="device-item"><span>${item.label}</span>${href ? `<a class="ip-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(item.value)} <ha-icon icon="mdi:open-in-new" aria-hidden="true"></ha-icon></a>` : `<span class="device-val">${esc(item.value)}</span>`}</div>`;
        }
        return `<div class="device-item"><span>${item.label}</span><span class="device-val">${esc(item.value)}</span></div>`;
      }).join("")}</div>` : `<div class="empty">Informations complémentaires indisponibles</div>`;

      const deviceHtml = c.show_device === false ? "" : `
        <section class="device-section">
          <button type="button" class="details-toggle" data-details-toggle aria-expanded="${this._detailsOpen ? "true" : "false"}">
            <span><ha-icon icon="mdi:information-outline" aria-hidden="true"></ha-icon>Plus d’informations</span>
            <ha-icon class="chevron ${this._detailsOpen ? "expanded" : ""}" icon="mdi:chevron-down" aria-hidden="true"></ha-icon>
          </button>
          ${this._detailsOpen ? `<div class="device-details">${deviceDetails}</div>` : ""}
        </section>`;

      const showStatusBanner = !statusUnavailable && (hasAlert || statusClass === "bad" || statusClass === "warning" || statusClass === "printing" || statusClass === "off");
      const statusHtml = showStatusBanner ? `
        <div class="status-wrap">
          <button type="button" class="status ${statusClass}" data-entity="${esc(e.status)}">
            <span class="status-icon"><ha-icon icon="${statusIcon}" aria-hidden="true"></ha-icon></span>
            <span class="status-main">
              <span class="status-title">${esc(statusLabel)}</span>
              <span class="status-desc">${hasAlert ? "Une vérification est recommandée" : esc(this._value("status") || "État général de l'imprimante")}</span>
            </span>
          </button>
        </div>` : "";

      const compactHtml = statusUnavailable ? `
        <div class="compact-state">
          <div class="compact-icon"><ha-icon icon="mdi:printer-off" aria-hidden="true"></ha-icon></div>
          <div class="compact-copy">
            <span class="compact-title">Imprimante indisponible</span>
            <span>Le capteur de statut indique « ${esc(rawStatusState)} ». Les niveaux de toner et compteurs sont masqués jusqu’au retour de la connexion.</span>
          </div>
        </div>
        ${ipItem ? `<div class="compact-ip"><span>Interface imprimante</span>${ipUrl ? `<a class="ip-link" href="${esc(ipUrl)}" target="_blank" rel="noopener noreferrer">${esc(ipItem.value)} <ha-icon icon="mdi:open-in-new" aria-hidden="true"></ha-icon></a>` : `<span class="device-val">${esc(ipItem.value)}</span>`}</div>` : ""}
      ` : `${tonerHtml}${alertHtml}${counterHtml}${deviceHtml}`;

      const refreshAvailable = valid(this._state("refresh"));
      const refreshDisabled = !refreshAvailable || !!this._refreshing;
      const statusEntityAttr = e.status ? ` data-entity="${esc(e.status)}"` : "";

      this._card.innerHTML = `
        <div class="header">
          <div class="printer-icon"><ha-icon icon="mdi:printer" aria-hidden="true"></ha-icon></div>
          <div class="header-title">
            <div class="heading">${esc(c.title || DEFAULTS.title)}</div>
            <div class="subtitle">Dell C1760nw · Laser couleur</div>
          </div>
          <button type="button" class="header-state ${statusUnavailable ? "off" : statusClass}"${statusEntityAttr} title="Voir l'historique du statut">
            <span class="dot" aria-hidden="true"></span>${statusUnavailable ? "Indisponible" : esc(statusLabel)}
          </button>
        </div>
        ${statusHtml}
        ${compactHtml}
        <div class="footer">
          <span class="footer-note">${statusUnavailable ? "Connexion SNMP indisponible" : (hasAlert ? "Anomalie détectée" : "Surveillance SNMP active")}</span>
          ${c.show_refresh === false ? "" : `<button type="button" class="refresh ${this._refreshing ? "spinning" : ""}" data-refresh${refreshDisabled ? " disabled" : ""} title="${refreshAvailable ? "Forcer une lecture SNMP" : "Entité d'actualisation indisponible"}"><ha-icon icon="mdi:refresh" aria-hidden="true"></ha-icon>${this._refreshing ? "Actualisation…" : "Actualiser"}</button>`}
        </div>
      `;
    }
  }

  class DellC1760nwCardEditor extends HTMLElement {
    setConfig(config) {
      this._config = {
        ...DEFAULTS,
        ...config,
        entities: { ...DEFAULTS.entities, ...(config.entities || {}) }
      };
      this._renderForm(true);
    }

    set hass(hass) {
      this._hass = hass;
      if (this._form) {
        this._form.hass = hass;
      } else {
        this._renderForm(true);
      }
    }

    _renderForm(updateData) {
      if (!this._config || !this._hass) return;
      if (!this._form) {
        this._form = document.createElement("ha-form");
        this._form.schema = EDITOR_SCHEMA;
        this._form.computeLabel = (schema) => EDITOR_LABELS[schema.name] || schema.title || schema.name;
        this._form.addEventListener("value-changed", (ev) => {
          const values = ev.detail.value || {};
          const entities = {};
          for (const [key] of ENTITY_FIELDS) {
            entities[key] = values[`entity_${key}`] || "";
          }
          const next = {
            ...this._config,
            title: values.title ?? this._config.title,
            low_level: values.low_level ?? this._config.low_level,
            show_alerts: values.show_alerts ?? this._config.show_alerts,
            show_toners: values.show_toners ?? this._config.show_toners,
            show_counters: values.show_counters ?? this._config.show_counters,
            show_device: values.show_device ?? this._config.show_device,
            show_refresh: values.show_refresh ?? this._config.show_refresh,
            entities
          };
          this._config = next;
          this.dispatchEvent(new CustomEvent("config-changed", {
            detail: { config: next },
            bubbles: true,
            composed: true
          }));
        });
        this.appendChild(this._form);
      }
      this._form.hass = this._hass;
      if (updateData) {
        const data = {
          title: this._config.title,
          low_level: this._config.low_level,
          show_alerts: this._config.show_alerts,
          show_toners: this._config.show_toners,
          show_counters: this._config.show_counters,
          show_device: this._config.show_device,
          show_refresh: this._config.show_refresh
        };
        for (const [key] of ENTITY_FIELDS) {
          data[`entity_${key}`] = this._config.entities[key] || "";
        }
        this._form.data = data;
      }
    }
  }

  if (!customElements.get("dell-c1760nw-card")) {
    customElements.define("dell-c1760nw-card", DellC1760nwCard);
  }
  if (!customElements.get("dell-c1760nw-card-editor")) {
    customElements.define("dell-c1760nw-card-editor", DellC1760nwCardEditor);
  }

  window.customCards = window.customCards || [];
  if (!window.customCards.some(card => card.type === "dell-c1760nw-card")) {
    window.customCards.push({
      type: "dell-c1760nw-card",
      name: "Dell C1760nw",
      description: "État SNMP, alertes, toners et compteurs de l'imprimante Dell C1760nw.",
      preview: true,
      documentationURL: "https://github.com/mrzac/dell-c1760nw-card"
    });
  }

  console.info(
    `%c DELL C1760NW CARD %c ${VERSION}`,
    "background:#03a9f4;color:#fff;font-weight:700",
    "background:#455a64;color:#fff"
  );
})();
