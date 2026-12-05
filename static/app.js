const form = document.getElementById("modbusForm");
const connectBtn = document.getElementById("connectBtn");
const disconnectBtn = document.getElementById("disconnectBtn");
const startBtn = document.getElementById("startBtn");
const singleBtn = document.getElementById("singleBtn");
const stopBtn = document.getElementById("stopBtn");
const statusBadge = document.getElementById("statusBadge");
const connectionState = document.getElementById("connectionState");
const pollCountEl = document.getElementById("pollCount");
const validCountEl = document.getElementById("validCount");
const errorCountEl = document.getElementById("errorCount");
const lastResponseEl = document.getElementById("lastResponse");
const messageEl = document.getElementById("message");
const dataBody = document.getElementById("dataBody");
const functionCode = document.getElementById("function_code");
const lengthInput = document.getElementById("length");
const connectionType = document.getElementById("connection_type");
const ipVersion = document.getElementById("ip_version");
const ipInput = document.getElementById("ip");
const refreshPortsBtn = document.getElementById("refreshPortsBtn");
const serialPorts = document.getElementById("serialPorts");
const openFile = document.getElementById("openFile");
const fileNameEl = document.getElementById("fileName");
const appDialog = document.getElementById("appDialog");
const dialogTitle = document.getElementById("dialogTitle");
const dialogBody = document.getElementById("dialogBody");
const dialogCloseBtn = document.getElementById("dialogCloseBtn");
const dialogOkBtn = document.getElementById("dialogOkBtn");

const networkReminderShown = new Set();

function showNetworkSetup() {
  const mode = connectionType.value;
  if (mode === "modbus_rtu_serial") return;
  dialogContent.network.title = mode === "s7_tcp" ? "Siemens S7 — network setup" : "Modbus TCP — network setup";
  networkReminderShown.add(mode);
  showDialog("network");
}

const dialogContent = {
  network: {
    title: "Network setup",
    body: `
      <h3>Put the computer and device on the same subnet</h3>
      <p>For a direct Ethernet connection or a local switch, configure the network adapter on the <strong>computer running this utility</strong> to match the device's subnet.</p>
      <p>If the adapter does not already have a suitable address, set a <strong>manual / static IPv4 address</strong> in your operating system's network settings.</p>
      <dl class="network-example">
        <dt>Example PLC / device IP</dt><dd>192.168.1.10</dd>
        <dt>Computer static IP</dt><dd>192.168.1.20</dd>
        <dt>Subnet mask on both</dt><dd>255.255.255.0 (/24)</dd>
      </dl>
      <p>These are examples. Use an unused computer address in your actual device subnet. <strong>Never assign the same IP to both devices.</strong> For example, 192.168.0.20/24 is not in the same subnet as 192.168.1.10/24.</p>
      <ul>
        <li>Enter the <strong>PLC / device IP</strong> in Remote host, not the computer's IP.</li>
        <li>Modbus TCP normally uses port <strong>502</strong>; Siemens S7 uses <strong>102</strong>.</li>
        <li>A gateway is not required for a direct connection on the same subnet. Use your network's assigned gateway when routing is required.</li>
        <li>If DHCP already provides a suitable address, no static-IP change is needed. Different subnets can communicate through a correctly configured router.</li>
      </ul>
      <p>This dialog provides guidance only; the utility does not change or verify your computer's network settings. Close it, check the adapter settings, then click <strong>Establish Connection</strong>.</p>
    `,
  },
  help: {
    title: "Help & support",
    body: `
      <div class="guide-intro"><span class="eyebrow">HERIN ELECTRONICS / USER GUIDE</span>
      <h3>From connection to your first reading.</h3><p>Choose a protocol below. All device operations in this release are read only.</p></div>
      <details open><summary>01 · Quick start</summary><ol>
        <li>Connect your computer to the device network or USB-RS485 adapter.</li>
        <li>Select the connection type and enter the device settings.</li>
        <li>Choose the memory area, start address and number of values.</li>
        <li>Select <strong>Establish Connection</strong>, then <strong>Read Once</strong>.</li>
        <li>Use <strong>Start Poll</strong> for repeated reads and <strong>Stop</strong> to stop. Export CSV saves the latest successful block.</li>
      </ol></details>
      <details><summary>02 · Modbus TCP / Ethernet</summary><p>Use the device IP, usually port 502, and its configured device ID. For a direct cable connection, set the computer to a different unused IP in the same subnet. The Network / static IP setup button shows examples.</p><p>Functions 01/02 read bits; 03/04 read registers. <strong>Exact address</strong> sends the entered address; <strong>Display address (-1)</strong> subtracts one to match a one-based device manual.</p></details>
      <details><summary>03 · Modbus RTU / RS485</summary><p>Connect the adapter and install its manufacturer's driver if needed. Select Refresh Ports, then choose your serial port. Match baud rate, word length, parity, stop bits and device ID to the slave.</p><p>A successful connection only means the serial port opened. Read Once confirms a device response. If there is none, check A/B polarity, wiring, termination and line settings.</p></details>
      <details><summary>04 · Siemens S7</summary><p>Enter the PLC IP, port (usually 102), rack, slot and connection type. Select DB, Inputs or Markers; then choose a data type and byte offset.</p><p>Example: DB31, offset 8, REAL, count 1 reads <strong>DB31.DBD8</strong>. Absolute-address access must be enabled appropriately on the PLC. The utility does not write memory or control the CPU.</p></details>
      <details><summary>05 · Save, open & export</summary><p>File → Save / Save As stores connection settings as JSON. File → Open loads them. Changing settings requires a new connection check. Export CSV saves the latest reading with its timestamp and raw values.</p><p>In the desktop app, choose where to save using the system file dialog. Save settings and readings before quitting; unsaved data is not restored on the next launch.</p></details>
      <details><summary>06 · Troubleshooting</summary><ul><li><strong>Connection failed:</strong> check power, IP, port, subnet and firewall policy.</li><li><strong>Read failed:</strong> confirm device ID, register range, memory access and data type.</li><li><strong>Timeout:</strong> use a slower poll interval, increase timeout, and close competing masters.</li><li><strong>Old readings:</strong> failed reads retain the previous block with a stale-data notice; check the capture time.</li><li><strong>No serial ports:</strong> reconnect the adapter and check its driver and operating-system permissions.</li></ul></details>
      <div class="support-card"><strong>Need help from Herin Electronics?</strong><p>Email <a href="mailto:sales@herin.in" target="_blank" rel="noopener">sales@herin.in</a>. Include the version, operating system, protocol and exact error. Remove sensitive device or network details first.</p></div>
    `,
  },
  about: {
    title: "About Modbus Utility",
    body: `
      <div class="about-identity"><img src="/static/app-icon.png" alt="Herin Electronics"><div><span class="eyebrow">HERIN ELECTRONICS</span><h3>Modbus Utility</h3><p>Version ${document.body.dataset.version} · Build ${document.body.dataset.build}</p></div></div>
      <p class="about-lead">A local workspace for industrial device communication.</p>
      <p>Connect, inspect and monitor Modbus TCP, Modbus RTU / RS485 and Siemens S7 devices. Save connection profiles and export captured readings for your commissioning workflow.</p>
      <dl class="product-facts"><dt>Publisher</dt><dd>Herin Electronics</dd><dt>Operating mode</dt><dd>Read only · local device communication</dd><dt>Support</dt><dd><a href="mailto:sales@herin.in" target="_blank" rel="noopener">sales@herin.in</a></dd></dl>
      <p class="about-note">Making Electronics Easy</p>
    `,
  },
  info: {
    title: "Release notes",
    body: `<span class="eyebrow">VERSION ${document.body.dataset.version}</span><h3>A complete desktop workspace</h3>
      <ul><li>Dedicated application window with a branded startup screen and app icon.</li><li>Native Help menu and confirmation when quitting.</li><li>Native save dialogs for JSON profiles and CSV readings.</li><li>Expanded offline user guide, About information and visible version.</li><li>Modbus TCP, RTU and Siemens S7 read monitoring, configuration files and CSV export.</li></ul>
      <p>Updates are installed manually by replacing the application with a newer publisher-provided release. There is no automatic update service.</p>`,
  },
  licenses: {title: "Open-source licenses", body: '<pre id="licenseText">Loading bundled license notices…</pre>'},
  alerts: {
    title: "Alerts",
    body: `
      <h3>Connection Alerts</h3>
      <ul>
        <li>A successful browser connection does not guarantee device port 502 is reachable.</li>
        <li>For RS485, a successful connection means the serial port opened. Slave response is confirmed during Read Once or polling.</li>
        <li>If reads return 502, check device power, IP address, port, and network path.</li>
        <li>If values do not match ModScan, verify function code and address mode.</li>
        <li>Use slower polling when the device drops repeated TCP requests.</li>
      </ul>
    `,
  },
  privacy: {
    title: "Privacy Policy",
    body: `
      <h3>Privacy Policy</h3>
      <p>This local utility does not send Modbus data, IP addresses, or configuration files to any external server.</p>
      <p>Configuration files and CSV exports are saved locally. Device communication is performed between this computer and the configured Modbus or Siemens S7 device. There is no application telemetry or automatic update service.</p>
      <p>Do not store confidential network credentials or sensitive plant information in shared configuration files.</p>
    `,
  },
};

function closeMenus() {
  for (const menu of document.querySelectorAll(".menu.open")) {
    menu.classList.remove("open");
    menu.querySelector(".menu-trigger").setAttribute("aria-expanded", "false");
  }
}

function bindMenuBehavior() {
  for (const trigger of document.querySelectorAll(".menu-trigger")) {
    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const menu = trigger.closest(".menu");
      const wasOpen = menu.classList.contains("open");
      closeMenus();
      if (!wasOpen) { menu.classList.add("open"); trigger.setAttribute("aria-expanded", "true"); }
    });
  }

  for (const button of document.querySelectorAll(".menu-panel button")) {
    button.addEventListener("click", closeMenus);
  }

  document.addEventListener("click", closeMenus);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeMenus();
      closeDialog();
    }
  });
}

const s7Fields = ["s7_rack", "s7_slot", "s7_connection", "s7_area", "s7_db", "s7_offset", "s7_type", "s7_count"];

const configFields = [
  ...s7Fields,
  "connection_type",
  "ip_version",
  "ip",
  "port",
  "device_id",
  "timeout",
  "serial_port",
  "baudrate",
  "word_length",
  "parity",
  "stop_bits",
  "function_code",
  "start_address",
  "address_mode",
  "length",
  "interval",
];

let timer = null;
let busy = false;
let pollCount = 0;
let validCount = 0;
let errorCount = 0;
let connected = false;
let connectedKey = "";
let currentFileName = "Untitled configuration";
let latestRows = [];
let capturedAt = "";

function syncControls() {
  const locked = busy || Boolean(timer);
  for (const fieldset of form.querySelectorAll("fieldset")) fieldset.disabled = locked;
  document.getElementById("interval").disabled = locked;
  connectBtn.disabled = locked || connected;
  disconnectBtn.disabled = busy || !connected;
  singleBtn.disabled = locked || !connected;
  startBtn.disabled = locked || !connected;
  stopBtn.disabled = !timer;
  for (const [menu, button] of [["menuConnectBtn", connectBtn], ["menuDisconnectBtn", disconnectBtn], ["menuReadBtn", singleBtn], ["menuStartBtn", startBtn], ["menuStopBtn", stopBtn]]) {
    document.getElementById(menu).disabled = button.disabled;
  }
  for (const id of ["newBtn", "openBtn"]) document.getElementById(id).disabled = locked;
}

function clearResults(text = "Set the device parameters, connect, and select Read Once or Start Poll.") {
  latestRows = [];
  capturedAt = "";
  document.getElementById("exportBtn").disabled = true;
  document.getElementById("resultSummary").textContent = "No readings captured";
  document.getElementById("dataQuality").textContent = "Awaiting a successful read";
  dataBody.innerHTML = `<tr><td colspan="4" class="empty"><strong>No data received</strong><span>${escapeHtml(text)}</span></td></tr>`;
}

async function exportCsv() {
  if (!latestRows.length) return;
  const cell = value => '"' + String(value ?? "").replaceAll('"', '""') + '"';
  const records = [["Captured at", "Protocol", "Target", "Address", "Sent address / byte offset", "Value", "Raw hex"],
    ...latestRows.map(row => [capturedAt, connectionType.selectedOptions[0].text, connectionType.value === "modbus_rtu_serial" ? document.getElementById("serial_port").value : `${ipInput.value}:${document.getElementById("port").value}`, row.address, row.protocol_address, row.display, row.hex])];
  try {
    await saveText("herin-readings.csv", records.map(row => row.map(cell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  } catch (error) { showException("Export failed", error); }
}


function setStatus(text, className) {
  statusBadge.textContent = text;
  statusBadge.className = `badge ${className}`;
  connectionState.textContent = text;
  connectionState.className = className;
}

function setMessage(text, className = "") {
  messageEl.textContent = text;
  messageEl.className = `message ${className}`;
}

function showDialog(name) {
  const content = dialogContent[name];
  appDialog.classList.remove("error-dialog");
  dialogTitle.textContent = content.title;
  dialogBody.innerHTML = content.body;
  appDialog.classList.toggle("guide-dialog", name === "help");
  if (name === "licenses") {
    fetch("/static/third-party.txt").then(response => {
      if (!response.ok) throw new Error("Notices unavailable");
      return response.text();
    }).then(text => { const target = document.getElementById("licenseText"); if (target) target.textContent = text; })
    .catch(() => { const target = document.getElementById("licenseText"); if (target) target.textContent = "Unable to load notices. Contact sales@herin.in."; });
  }
  if (typeof appDialog.showModal === "function") {
    appDialog.showModal();
  } else {
    window.alert(`${content.title}\n\n${dialogBody.textContent.trim()}`);
  }
}

function showException(title, error) {
  const message = error instanceof Error ? error.message : String(error);
  appDialog.classList.add("error-dialog");
  dialogTitle.textContent = title;
  dialogBody.innerHTML = `
    <h3>${title}</h3>
    <p>${escapeHtml(message)}</p>
  `;
  if (typeof appDialog.showModal === "function") {
    appDialog.showModal();
  } else {
    window.alert(`${title}\n\n${message}`);
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function closeDialog() {
  if (appDialog.open) appDialog.close();
}

function updateStats() {
  pollCountEl.textContent = pollCount;
  validCountEl.textContent = validCount;
  errorCountEl.textContent = errorCount;
}

function payloadFromForm() {
  return {
    ...Object.fromEntries(s7Fields.map(id => [id, document.getElementById(id).value])),
    connection_type: document.getElementById("connection_type").value,
    ip_version: document.getElementById("ip_version").value,
    ip: document.getElementById("ip").value,
    port: Number(document.getElementById("port").value),
    serial_port: document.getElementById("serial_port").value,
    baudrate: Number(document.getElementById("baudrate").value),
    word_length: Number(document.getElementById("word_length").value),
    parity: document.getElementById("parity").value,
    stop_bits: Number(document.getElementById("stop_bits").value),
    device_id: Number(document.getElementById("device_id").value),
    function_code: Number(document.getElementById("function_code").value),
    start_address: Number(document.getElementById("start_address").value),
    address_mode: document.getElementById("address_mode").value,
    length: Number(document.getElementById("length").value),
    timeout: Number(document.getElementById("timeout").value),
  };
}

function getConfig() {
  const config = {};
  for (const fieldName of configFields) {
    const field = document.getElementById(fieldName);
    if (field) config[fieldName] = field.value;
  }
  return {
    application: "Modbus Utility",
    version: 1,
    saved_at: new Date().toISOString(),
    config,
  };
}

function applyConfig(fileData, name = "Opened configuration") {
  if (busy || timer) throw new Error("Stop communication before opening a configuration.");
  if (!fileData || typeof fileData !== "object" || Array.isArray(fileData)) throw new Error("Invalid configuration file.");
  const config = fileData.config || fileData;
  if (typeof config !== "object" || Array.isArray(config)) throw new Error("Invalid configuration fields.");
  if (config.connection_type && !["modbus_tcp_remote", "modbus_rtu_serial", "s7_tcp"].includes(config.connection_type)) throw new Error("Unsupported connection type in configuration.");
  form.reset();
  for (const [fieldName, value] of Object.entries(config)) {
    const field = document.getElementById(fieldName);
    if (field && configFields.includes(fieldName)) field.value = value;
  }
  currentFileName = name;
  fileNameEl.textContent = currentFileName;
  resetConnection();
  updateLengthLimit();
  updateConnectionMode();
  setMessage(`Loaded ${name}.`);
}

async function saveText(name, content, type) {
  if (window.pywebview?.api?.save_document) {
    return await window.pywebview.api.save_document(name, content);
  }
  const url = URL.createObjectURL(new Blob([content], {type}));
  const link = document.createElement("a");
  link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}

async function downloadConfig(name) {
  const saved = await saveText(name, JSON.stringify(getConfig(), null, 2), "application/json");
  if (!saved) return;
  currentFileName = saved;
  fileNameEl.textContent = saved;
  setMessage(`Saved ${saved}.`, "ok");
}

async function saveConfig(saveAs = false) {
  let name = currentFileName;
  if (window.pywebview?.api?.save_document) {
    if (name === "Untitled configuration") name = "modbus-config.json";
  } else if (saveAs || name === "Untitled configuration") {
    name = window.prompt("Configuration file name", "modbus-config.json");
    if (!name) return;
  }
  if (!name.endsWith(".json")) name = `${name}.json`;
  try { await downloadConfig(name); }
  catch (error) { showException("Save failed", error); }
}

function newConfig() {
  if (busy || timer) return;
  if (timer) stopPolling();
  form.reset();
  currentFileName = "Untitled configuration";
  fileNameEl.textContent = currentFileName;
  pollCount = 0;
  validCount = 0;
  errorCount = 0;
  lastResponseEl.textContent = "—";
  document.getElementById("responseTime").textContent = "Waiting for data";
  updateStats();
  dataBody.innerHTML = '<tr><td colspan="4" class="empty">No data.</td></tr>';
  updateLengthLimit();
  updateConnectionMode();
  resetConnection();
}

function connectionKey() {
  const payload = payloadFromForm();
  return [
    payload.connection_type,
    payload.ip_version,
    payload.ip,
    payload.port,
    payload.serial_port,
    payload.baudrate,
    payload.word_length,
    payload.parity,
    payload.stop_bits,
    payload.timeout,
    payload.s7_rack, payload.s7_slot, payload.s7_connection,
  ].join("|");
}

function setConnected(value) {
  connected = value;
  connectedKey = value ? connectionKey() : "";
  startBtn.disabled = !value;
  singleBtn.disabled = !value;
  disconnectBtn.disabled = !value;
  connectBtn.disabled = value;
  syncControls();
  if (!timer) {
    setStatus(value ? "Connected" : "Disconnected", value ? "running" : "idle");
  }
}

function resetConnection() {
  if (timer) stopPolling();
  setConnected(false);
  clearResults();
  setMessage("Communication settings changed. Establish connection again.");
}

function handleTransportFieldChange() {
  resetConnection();
}

function validateNetworkMode() {
  if (connectionType.value !== "modbus_rtu_serial" && ipVersion.value === "ipv4" && ipInput.value.includes(":")) {
    throw new Error("IPv4 mode requires an IPv4 address.");
  }
  if (connectionType.value !== "modbus_rtu_serial" && ipVersion.value === "ipv6" && !ipInput.value.includes(":")) {
    throw new Error("IPv6 mode requires an IPv6 address.");
  }
}

async function connectDevice() {
  if (busy || timer) return;
  if (connectionType.value !== "modbus_rtu_serial" && !networkReminderShown.has(connectionType.value)) {
    showNetworkSetup();
    return;
  }
  if (!form.reportValidity()) return;

  try {
    validateNetworkMode();
  } catch (error) {
    setStatus("Error", "error");
    setMessage(error.message, "error");
    showException("Connection Configuration Error", error);
    return;
  }

  busy = true;
  syncControls();
  setStatus("Connecting", "idle");
  setMessage("Establishing device connection...");

  try {
    const response = await fetch("/api/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadFromForm()),
    });
    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(result.error || "Connection failed.");
    }

    setConnected(true);
    setMessage(`${result.message} Ready for data reading.`, "ok");
  } catch (error) {
    setConnected(false);
    setStatus("Error", "error");
    setMessage(error.message, "error");
    showException("Connection Failed", error);
  } finally {
    busy = false;
    syncControls();
  }
}

async function refreshSerialPorts() {
  refreshPortsBtn.disabled = true;
  try {
    const response = await fetch("/api/serial-ports");
    const result = await response.json();
    if (!response.ok || !result.ok) {
      throw new Error(result.error || "Could not list serial ports.");
    }

    serialPorts.innerHTML = result.ports
      .map((port) => `<option value="${escapeHtml(port.device)}">${escapeHtml(port.description || port.device)}</option>`)
      .join("");
    setMessage(`${result.ports.length} serial port(s) found.`, "ok");
  } catch (error) {
    setMessage(error.message, "error");
    showException("Serial Port Scan Failed", error);
  } finally {
    refreshPortsBtn.disabled = connectionType.value !== "modbus_rtu_serial";
  }
}

function disconnectDevice() {
  if (busy) return;
  if (timer) stopPolling();
  setConnected(false);
  setMessage("Disconnected. Displayed values are from the last successful read.");
  document.getElementById("dataQuality").textContent = "Disconnected · last captured values";
}

function renderRows(rows) {
  latestRows = rows;
  capturedAt = new Date().toISOString();
  document.getElementById("exportBtn").disabled = !rows.length;
  document.getElementById("resultSummary").textContent = `${rows.length} value${rows.length === 1 ? "" : "s"} · latest successful read`;
  document.getElementById("dataQuality").textContent = `Captured ${new Date(capturedAt).toLocaleTimeString()}`;
  if (!rows.length) {
    dataBody.innerHTML = '<tr><td colspan="4" class="empty">No values returned.</td></tr>';
    return;
  }

  dataBody.innerHTML = rows
    .map(
      (row) => `
        <tr>
          <td>${escapeHtml(row.address)}</td>
          <td>${escapeHtml(row.protocol_address)}</td>
          <td>${escapeHtml(row.display)}</td>
          <td>${escapeHtml(row.hex || "-")}</td>
        </tr>
      `,
    )
    .join("");
}

async function readOnce() {
  if (busy) return;
  if (!connected || connectedKey !== connectionKey()) {
    setConnected(false);
    const error = new Error("Connection settings changed. Establish connection again.");
    setMessage(error.message, "error");
    showException("Connection Required", error);
    return;
  }

  busy = true;
  const startedAt = performance.now();
  syncControls();
  pollCount += 1;
  updateStats();
  setStatus(timer ? "Polling" : "Reading", timer ? "running" : "idle");

  try {
    const response = await fetch("/api/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payloadFromForm()),
    });
    const result = await response.json();

    if (!response.ok || !result.ok) {
      throw new Error(result.error || "Read failed.");
    }

    validCount += 1;
    lastResponseEl.textContent = new Date().toLocaleTimeString();
    renderRows(result.data);
    setMessage(
      `${result.function}: ${result.count} value(s). Sent start address ${result.protocol_address}.`,
      "ok",
    );
    setStatus(timer ? "Polling" : "Ready", "running");
    document.getElementById("responseTime").textContent = `${Math.round(performance.now() - startedAt)} ms · request duration`;
    updateStats();
  } catch (error) {
    errorCount += 1;
    document.getElementById("dataQuality").textContent = latestRows.length ? "Read failed · displayed values are stale" : "Read failed · no data";
    setMessage(error.message, "error");
    if (timer) {
      stopPolling();
      setConnected(false);
      setStatus("Disconnected", "error");
      setMessage(`${error.message} Polling stopped and connection released.`, "error");
    } else {
      setStatus("Error", "error");
    }
    showException("Read Failed", error);
    updateStats();
  } finally {
    busy = false;
    syncControls();
  }
}

function startPolling() {
  if (busy || timer || !form.reportValidity()) return;
  if (!connected || connectedKey !== connectionKey()) {
    setConnected(false);
    const error = new Error("Establish connection before polling.");
    setMessage(error.message, "error");
    showException("Connection Required", error);
    return;
  }

  const interval = Number(document.getElementById("interval").value);
  startBtn.disabled = true;
  stopBtn.disabled = false;
  singleBtn.disabled = true;
  connectBtn.disabled = true;
  disconnectBtn.disabled = true;
  setStatus("Polling", "running");
  timer = window.setInterval(readOnce, interval);
  syncControls();
  readOnce();
}

function stopPolling() {
  if (timer) {
    window.clearInterval(timer);
    timer = null;
  }
  startBtn.disabled = !connected;
  stopBtn.disabled = true;
  singleBtn.disabled = !connected;
  connectBtn.disabled = connected;
  disconnectBtn.disabled = !connected;
  syncControls();
  setStatus(busy ? "Finishing read" : (connected ? "Ready" : "Disconnected"), connected ? "running" : "idle");
}

function updateLengthLimit() {
  const isRegisterRead = Number(functionCode.value) >= 3;
  lengthInput.max = isRegisterRead ? "125" : "2000";
  if (Number(lengthInput.value) > Number(lengthInput.max)) {
    lengthInput.value = lengthInput.max;
  }
}

function updateConnectionMode() {
  const serialFields = ["serial_port", "baudrate", "word_length", "parity", "stop_bits"];
  const tcpMode = connectionType.value !== "modbus_rtu_serial";
  const s7Mode = connectionType.value === "s7_tcp";
  document.getElementById("networkSetupBtn").hidden = !tcpMode;
  document.getElementById("s7Fields").hidden = !s7Mode;
  document.getElementById("readFields").hidden = s7Mode;
  document.getElementById("serialFields").hidden = tcpMode;
  for (const id of ["ip", "ip_version", "port"]) document.getElementById(id).closest("label").hidden = !tcpMode;
  for (const id of s7Fields) document.getElementById(id).disabled = !s7Mode;
  for (const id of ["device_id", "function_code", "start_address", "address_mode", "length"]) {
    document.getElementById(id).disabled = s7Mode;
    document.getElementById(id).closest("label").hidden = s7Mode;
  }
  for (const fieldName of serialFields) {
    document.getElementById(fieldName).disabled = tcpMode;
  }
  refreshPortsBtn.disabled = tcpMode;
  for (const fieldName of ["ip_version", "ip", "port"]) {
    document.getElementById(fieldName).disabled = !tcpMode;
  }
  document.getElementById("serial_port").required = !tcpMode;
  ipInput.required = tcpMode;
  ipInput.placeholder = ipVersion.value === "ipv6" ? "fe80::1" : "192.168.1.7";
  document.querySelector(".status-bar span:nth-child(2)").textContent = tcpMode
    ? (s7Mode ? "Mode: Siemens S7 TCP" : "Mode: Modbus TCP")
    : "Mode: Modbus RTU RS485";
  if (!tcpMode) {
    refreshSerialPorts();
  }
}

form.addEventListener("submit", event => event.preventDefault());
document.getElementById("networkSetupBtn").addEventListener("click", showNetworkSetup);
document.getElementById("sidebarHelpBtn").addEventListener("click", () => showDialog("help"));
document.getElementById("exportBtn").addEventListener("click", exportCsv);
for (const id of ["device_id", "function_code", "start_address", "address_mode", "length", "s7_area", "s7_db", "s7_offset", "s7_type", "s7_count"]) {
  document.getElementById(id).addEventListener("change", resetConnection);
}
connectBtn.addEventListener("click", connectDevice);
disconnectBtn.addEventListener("click", disconnectDevice);
startBtn.addEventListener("click", startPolling);
stopBtn.addEventListener("click", stopPolling);
refreshPortsBtn.addEventListener("click", refreshSerialPorts);
singleBtn.addEventListener("click", () => {
  if (form.reportValidity()) readOnce();
});
document.getElementById("menuConnectBtn").addEventListener("click", connectDevice);
document.getElementById("menuDisconnectBtn").addEventListener("click", disconnectDevice);
document.getElementById("menuReadBtn").addEventListener("click", () => {
  if (form.reportValidity()) readOnce();
});
document.getElementById("menuStartBtn").addEventListener("click", startPolling);
document.getElementById("menuStopBtn").addEventListener("click", stopPolling);

document.getElementById("newBtn").addEventListener("click", newConfig);
document.getElementById("openBtn").addEventListener("click", () => openFile.click());
document.getElementById("saveBtn").addEventListener("click", () => saveConfig(false));
document.getElementById("saveAsBtn").addEventListener("click", () => saveConfig(true));
document.getElementById("alertsBtn").addEventListener("click", () => showDialog("alerts"));
document.getElementById("infoBtn").addEventListener("click", () => showDialog("info"));
document.getElementById("aboutBtn").addEventListener("click", () => showDialog("about"));
document.getElementById("privacyBtn").addEventListener("click", () => showDialog("privacy"));
document.getElementById("helpBtn").addEventListener("click", () => showDialog("help"));
dialogCloseBtn.addEventListener("click", closeDialog);
dialogOkBtn.addEventListener("click", closeDialog);
appDialog.addEventListener("click", (event) => {
  if (event.target === appDialog) closeDialog();
});

openFile.addEventListener("change", async () => {
  const file = openFile.files[0];
  if (!file) return;
  if (file.size > 65536) { showException("Open Failed", "Configuration file must be smaller than 64 KB."); openFile.value = ""; return; }
  try {
    const text = await file.text();
    applyConfig(JSON.parse(text), file.name);
  } catch (error) {
    setMessage(`Open failed: ${error.message}`, "error");
    showException("Open Failed", error);
  } finally {
    openFile.value = "";
  }
});

functionCode.addEventListener("change", updateLengthLimit);
connectionType.addEventListener("change", () => {
  document.getElementById("port").value = connectionType.value === "s7_tcp" ? 102 : 502;
  if (connectionType.value === "s7_tcp" && !ipInput.value) ipInput.value = "192.168.1.10";
  updateConnectionMode();
  handleTransportFieldChange();
  if (connectionType.value !== "modbus_rtu_serial" && !networkReminderShown.has(connectionType.value)) showNetworkSetup();
});
ipVersion.addEventListener("change", () => {
  updateConnectionMode();
  handleTransportFieldChange();
});
for (const fieldName of [
  "ip",
  "port",
  "serial_port",
  "baudrate",
  "word_length",
  "parity",
  "stop_bits",
  "timeout", "s7_rack", "s7_slot", "s7_connection",
]) {
  const field = document.getElementById(fieldName);
  field.addEventListener("input", handleTransportFieldChange);
  field.addEventListener("change", handleTransportFieldChange);
}

updateLengthLimit();
updateConnectionMode();
bindMenuBehavior();
setConnected(false);
setMessage("Establish connection before reading.");

document.getElementById("versionBtn").addEventListener("click", () => showDialog("about"));
document.getElementById("licensesBtn").addEventListener("click", () => showDialog("licenses"));
