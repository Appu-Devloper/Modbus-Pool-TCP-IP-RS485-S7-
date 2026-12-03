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

const dialogContent = {
  help: {
    title: "Help",
    body: `
      <h3>Using Modbus Utility</h3>
      <ul>
        <li>Enter the remote host, port, device ID, timeout, and read definition.</li>
        <li>Click Establish Connection before Read Once or Start Poll.</li>
        <li>Use Display address (-1) when matching ModScan display addresses.</li>
        <li>Close other Modbus masters if the device allows only one client.</li>
        <li>For RS485, select Modbus RTU RS485 Serial and enter the serial port and line settings.</li>
      </ul>
    `,
  },
  about: {
    title: "About Herin Electronics",
    body: `
      <h3>Herin Electronics</h3>
      <p>Herin Electronics provides industrial electronics, automation, testing, and device communication solutions.</p>
      <p>This utility is built for Modbus TCP testing, commissioning, and device communication workflows.</p>
    `,
  },
  info: {
    title: "Information",
    body: `
      <h3>Application Information</h3>
      <ul>
        <li>Application: Modbus Utility</li>
        <li>Communication modes: Modbus TCP Server Remote and Modbus RTU RS485 Serial</li>
        <li>Supported read functions: 01, 02, 03, 04</li>
        <li>Configuration files are saved as JSON from the browser.</li>
      </ul>
    `,
  },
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
      <p>Configuration files are opened and saved locally through your browser. Device communication is performed only between this computer and the configured Modbus device.</p>
      <p>Do not store confidential network credentials or sensitive plant information in shared configuration files.</p>
    `,
  },
};

function closeMenus() {
  for (const menu of document.querySelectorAll(".menu.open")) {
    menu.classList.remove("open");
  }
}

function bindMenuBehavior() {
  for (const trigger of document.querySelectorAll(".menu-trigger")) {
    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const menu = trigger.closest(".menu");
      const wasOpen = menu.classList.contains("open");
      closeMenus();
      if (!wasOpen) menu.classList.add("open");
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

const configFields = [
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

function setStatus(text, className) {
  statusBadge.textContent = text;
  statusBadge.className = `badge ${className}`;
  connectionState.textContent = text;
}

function setMessage(text, className = "") {
  messageEl.textContent = text;
  messageEl.className = className;
}

function showDialog(name) {
  const content = dialogContent[name];
  appDialog.classList.remove("error-dialog");
  dialogTitle.textContent = content.title;
  dialogBody.innerHTML = content.body;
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
  const config = fileData.config || fileData;
  for (const [fieldName, value] of Object.entries(config)) {
    const field = document.getElementById(fieldName);
    if (field) field.value = value;
  }
  currentFileName = name;
  fileNameEl.textContent = currentFileName;
  resetConnection();
  updateLengthLimit();
  updateConnectionMode();
  setMessage(`Loaded ${name}.`);
}

function downloadConfig(name) {
  const blob = new Blob([JSON.stringify(getConfig(), null, 2)], {
    type: "application/json",
  });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  URL.revokeObjectURL(link.href);
  currentFileName = name;
  fileNameEl.textContent = currentFileName;
  setMessage(`Saved ${name}.`, "ok");
}

function saveConfig(saveAs = false) {
  let name = currentFileName;
  if (saveAs || name === "Untitled configuration") {
    name = window.prompt("Configuration file name", "modbus-config.json");
    if (!name) return;
  }
  if (!name.endsWith(".json")) name = `${name}.json`;
  downloadConfig(name);
}

function newConfig() {
  if (timer) stopPolling();
  form.reset();
  currentFileName = "Untitled configuration";
  fileNameEl.textContent = currentFileName;
  pollCount = 0;
  validCount = 0;
  errorCount = 0;
  lastResponseEl.textContent = "-";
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
  ].join("|");
}

function setConnected(value) {
  connected = value;
  connectedKey = value ? connectionKey() : "";
  startBtn.disabled = !value;
  singleBtn.disabled = !value;
  disconnectBtn.disabled = !value;
  connectBtn.disabled = value;
  if (!timer) {
    setStatus(value ? "Connected" : "Disconnected", value ? "running" : "idle");
  }
}

function resetConnection() {
  if (timer) stopPolling();
  setConnected(false);
  setMessage("Communication settings changed. Establish connection again.");
}

function handleTransportFieldChange() {
  resetConnection();
}

function validateNetworkMode() {
  if (connectionType.value === "modbus_tcp_remote" && ipVersion.value === "ipv4" && ipInput.value.includes(":")) {
    throw new Error("IPv4 mode requires an IPv4 address.");
  }
  if (connectionType.value === "modbus_tcp_remote" && ipVersion.value === "ipv6" && !ipInput.value.includes(":")) {
    throw new Error("IPv6 mode requires an IPv6 address.");
  }
}

async function connectDevice() {
  if (!form.reportValidity() || busy) return;

  try {
    validateNetworkMode();
  } catch (error) {
    setStatus("Error", "error");
    setMessage(error.message, "error");
    showException("Connection Configuration Error", error);
    return;
  }

  busy = true;
  connectBtn.disabled = true;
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
    refreshPortsBtn.disabled = connectionType.value === "modbus_tcp_remote";
  }
}

function disconnectDevice() {
  if (timer) stopPolling();
  setConnected(false);
  setMessage("Disconnected.");
}

function renderRows(rows) {
  if (!rows.length) {
    dataBody.innerHTML = '<tr><td colspan="4" class="empty">No values returned.</td></tr>';
    return;
  }

  dataBody.innerHTML = rows
    .map(
      (row) => `
        <tr>
          <td>${row.address}</td>
          <td>${row.protocol_address}</td>
          <td>${row.display}</td>
          <td>${row.hex || "-"}</td>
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
    if (timer) setStatus("Polling", "running");
    updateStats();
  } catch (error) {
    errorCount += 1;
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
  }
}

function startPolling() {
  if (!form.reportValidity() || timer) return;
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
  readOnce();
  timer = window.setInterval(readOnce, interval);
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
  setStatus(connected ? "Connected" : "Disconnected", connected ? "running" : "idle");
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
  const tcpMode = connectionType.value === "modbus_tcp_remote";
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
    ? "Mode: Modbus TCP"
    : "Mode: Modbus RTU RS485";
  if (!tcpMode) {
    refreshSerialPorts();
  }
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
  updateConnectionMode();
  handleTransportFieldChange();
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
  "timeout",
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
