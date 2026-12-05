from __future__ import annotations

import errno
import os
import re
import socket
import subprocess
from dataclasses import dataclass
from typing import Any

from flask import Flask, jsonify, render_template, request, send_from_directory
from pymodbus.client import ModbusSerialClient, ModbusTcpClient
from pymodbus.exceptions import ModbusException
from serial.tools import list_ports
from s7_reader import parse_s7, execute_s7
from app_metadata import APP_VERSION, APP_BUILD, PUBLISHER, SUPPORT_EMAIL


app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 64 * 1024


@app.before_request
def validate_api_payload():
    if app.config.get("DESKTOP_ORIGIN"):
        if request.host_url.rstrip('/') != app.config["DESKTOP_ORIGIN"]:
            return jsonify(ok=False, error="Invalid desktop host."), 403
        if request.headers.get("Origin") not in (None, app.config["DESKTOP_ORIGIN"]):
            return jsonify(ok=False, error="Cross-origin desktop requests are not allowed."), 403
    if request.path.startswith("/api/") and request.method == "POST":
        if not request.is_json:
            return jsonify(ok=False, error="A JSON request body is required."), 415
        if not isinstance(request.get_json(silent=True), dict):
            return jsonify(ok=False, error="Request body must be a JSON object."), 400


@app.errorhandler(413)
def payload_too_large(error):
    return jsonify(ok=False, error="Request body exceeds the 64 KB limit."), 413


@app.after_request
def response_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
    if app.config.get("DESKTOP_ORIGIN"):
        # pywebview generates its native file-dialog bridge with Function().
        # Keep inline scripts and remote sources blocked; browser mode stays stricter.
        response.headers["Content-Security-Policy"] += "; script-src 'self' 'unsafe-eval'"
    if request.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


MAX_LENGTH = 2000
MAX_REGISTER_LENGTH = 125
MAX_COIL_LENGTH = 2000
APP_PORT = 8080


ETHERNET_NAMES = ("eth", "enp", "ens", "eno", "end", "usb", "lan")
WIFI_NAMES = ("wlan", "wifi", "wi-fi", "wl", "airport")


FUNCTIONS = {
    1: {
        "label": "01 Coil Status",
        "reader": "read_coils",
        "kind": "bit",
        "max_length": MAX_COIL_LENGTH,
    },
    2: {
        "label": "02 Input Status",
        "reader": "read_discrete_inputs",
        "kind": "bit",
        "max_length": MAX_COIL_LENGTH,
    },
    3: {
        "label": "03 Holding Register",
        "reader": "read_holding_registers",
        "kind": "register",
        "max_length": MAX_REGISTER_LENGTH,
    },
    4: {
        "label": "04 Input Register",
        "reader": "read_input_registers",
        "kind": "register",
        "max_length": MAX_REGISTER_LENGTH,
    },
}


@dataclass
class ModbusRequest:
    connection_type: str
    ip: str
    port: int
    serial_port: str
    baudrate: int
    word_length: int
    parity: str
    stop_bits: int
    device_id: int
    function_code: int
    start_address: int
    protocol_address: int
    address_mode: str
    length: int
    timeout: float


def parse_request(payload: dict[str, Any]) -> ModbusRequest:
    connection_type = str(payload.get("connection_type", "modbus_tcp_remote")).strip()
    ip = str(payload.get("ip", "")).strip()
    serial_port = str(payload.get("serial_port", "")).strip()

    if connection_type not in {"modbus_tcp_remote", "modbus_rtu_serial"}:
        raise ValueError("Unsupported connection type.")
    if connection_type == "modbus_tcp_remote" and not ip:
        raise ValueError("IP address is required.")
    if connection_type == "modbus_rtu_serial" and not serial_port:
        raise ValueError("Serial port name is required for RS485 / Modbus RTU.")

    try:
        port = int(payload.get("port", 502))
        baudrate = int(payload.get("baudrate", 9600))
        word_length = int(payload.get("word_length", 8))
        stop_bits = int(payload.get("stop_bits", 1))
        device_id = int(payload.get("device_id", 1))
        function_code = int(payload.get("function_code", 3))
        start_address = int(payload.get("start_address", 0))
        address_mode = str(payload.get("address_mode", "exact")).strip()
        length = int(payload.get("length", 1))
        timeout = float(payload.get("timeout", 3))
    except (TypeError, ValueError) as exc:
        raise ValueError("Port, serial settings, device ID, start address, length, and timeout must be numbers.") from exc

    parity = str(payload.get("parity", "N")).strip().upper()
    parity_map = {
        "NONE": "N",
        "N": "N",
        "EVEN": "E",
        "E": "E",
        "ODD": "O",
        "O": "O",
    }
    if parity not in parity_map:
        raise ValueError("Parity must be None, Even, or Odd.")
    parity = parity_map[parity]

    if not 1 <= port <= 65535:
        raise ValueError("Port must be between 1 and 65535.")
    if baudrate not in {1200, 2400, 4800, 9600, 19200, 38400, 57600, 115200}:
        raise ValueError("Unsupported baud rate.")
    if word_length not in {7, 8}:
        raise ValueError("Word length must be 7 or 8.")
    if stop_bits not in {1, 2}:
        raise ValueError("Stop bits must be 1 or 2.")
    if not 0 <= device_id <= 247:
        raise ValueError("Device ID must be between 0 and 247.")
    if function_code not in FUNCTIONS:
        raise ValueError("Unsupported function code.")
    if not 0 <= start_address <= 65535:
        raise ValueError("Start address must be between 0 and 65535.")
    if address_mode not in {"exact", "display"}:
        raise ValueError("Address mode must be exact or display.")

    protocol_address = start_address - 1 if address_mode == "display" else start_address
    if not 0 <= protocol_address <= 65535:
        raise ValueError("Protocol address must be between 0 and 65535.")

    max_length = FUNCTIONS[function_code]["max_length"]
    if protocol_address + length > 65536:
        raise ValueError("Read extends beyond protocol address 65535.")
    if not 1 <= length <= max_length:
        raise ValueError(f"Length must be between 1 and {max_length} for this function.")
    if not 0.2 <= timeout <= 30:
        raise ValueError("Timeout must be between 0.2 and 30 seconds.")

    return ModbusRequest(
        connection_type=connection_type,
        ip=ip,
        port=port,
        serial_port=serial_port,
        baudrate=baudrate,
        word_length=word_length,
        parity=parity,
        stop_bits=stop_bits,
        device_id=device_id,
        function_code=function_code,
        start_address=start_address,
        protocol_address=protocol_address,
        address_mode=address_mode,
        length=length,
        timeout=timeout,
    )


def open_client(modbus_request: ModbusRequest) -> ModbusTcpClient | ModbusSerialClient:
    if modbus_request.connection_type == "modbus_rtu_serial":
        client = ModbusSerialClient(
            port=modbus_request.serial_port,
            baudrate=modbus_request.baudrate,
            bytesize=modbus_request.word_length,
            parity=modbus_request.parity,
            stopbits=modbus_request.stop_bits,
            timeout=modbus_request.timeout,
        )
        target = f"{modbus_request.serial_port} @ {modbus_request.baudrate}-{modbus_request.word_length}{modbus_request.parity}{modbus_request.stop_bits}"
    else:
        client = ModbusTcpClient(
            host=modbus_request.ip,
            port=modbus_request.port,
            timeout=modbus_request.timeout,
        )
        target = f"{modbus_request.ip}:{modbus_request.port}"

    if not client.connect():
        client.close()
        raise ConnectionError(f"Connection failed to {target}.")
    return client


def format_values(req_data: ModbusRequest, response: Any) -> list[dict[str, Any]]:
    function = FUNCTIONS[req_data.function_code]
    raw_values = response.bits if function["kind"] == "bit" else response.registers
    values = raw_values[: req_data.length]

    rows = []
    for offset, value in enumerate(values):
        display_address = req_data.start_address + offset
        protocol_address = req_data.protocol_address + offset
        if function["kind"] == "bit":
            bit_value = 1 if value else 0
            rows.append(
                {
                    "address": display_address,
                    "protocol_address": protocol_address,
                    "value": bit_value,
                    "display": str(bit_value),
                    "hex": "",
                }
            )
        else:
            register_value = int(value)
            rows.append(
                {
                    "address": display_address,
                    "protocol_address": protocol_address,
                    "value": register_value,
                    "display": str(register_value),
                    "hex": f"0x{register_value:04X}",
                }
            )
    return rows


def interface_priority(name: str) -> int:
    lower_name = name.lower()
    if lower_name.startswith(ETHERNET_NAMES):
        return 0
    if lower_name.startswith(WIFI_NAMES) or "wi-fi" in lower_name or "wireless" in lower_name:
        return 1
    return 2


def get_preferred_host_ip() -> tuple[str, str]:
    interfaces = get_ipv4_interfaces()
    if interfaces:
        interface_name, ip_address = sorted(interfaces, key=lambda item: interface_priority(item[0]))[0]
        return interface_name, ip_address

    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            return "default route", sock.getsockname()[0]
    except OSError:
        return "localhost", "127.0.0.1"


def get_ipv4_interfaces() -> list[tuple[str, str]]:
    for command in (["ifconfig"], ["ip", "-o", "-4", "addr", "show"], ["ipconfig", "getifaddr", "en0"]):
        try:
            output = subprocess.check_output(command, text=True, stderr=subprocess.DEVNULL)
        except (OSError, subprocess.CalledProcessError):
            continue

        if command[0] == "ifconfig":
            interfaces = parse_ifconfig(output)
        elif command[0] == "ip":
            interfaces = parse_ip_addr(output)
        else:
            interfaces = [("en0", output.strip())] if output.strip() else []

        interfaces = [(name, ip) for name, ip in interfaces if is_usable_ip(ip)]
        if interfaces:
            return interfaces

    return []


def parse_ifconfig(output: str) -> list[tuple[str, str]]:
    interfaces = []
    current_name = ""

    for line in output.splitlines():
        if line and not line.startswith(("\t", " ")):
            current_name = line.split(":", 1)[0].strip()
            continue

        match = re.search(r"\binet\s+(\d+\.\d+\.\d+\.\d+)", line)
        if current_name and match:
            interfaces.append((current_name, match.group(1)))

    return interfaces


def parse_ip_addr(output: str) -> list[tuple[str, str]]:
    interfaces = []
    for line in output.splitlines():
        parts = line.split()
        if len(parts) >= 4 and parts[2] == "inet":
            interfaces.append((parts[1], parts[3].split("/", 1)[0]))
    return interfaces


def is_usable_ip(ip_address: str) -> bool:
    return not (
        ip_address.startswith("127.")
        or ip_address.startswith("169.254.")
        or ip_address == "0.0.0.0"
    )


@app.get("/")
def index():
    return render_template("index.html", app_version=APP_VERSION, app_build=APP_BUILD, publisher=PUBLISHER, support_email=SUPPORT_EMAIL)


@app.get("/logo.png")
def logo():
    return send_from_directory(app.root_path, "logo.png")


@app.get("/api/serial-ports")
def serial_ports():
    ports = [
        {
            "device": port.device,
            "description": port.description,
            "hwid": port.hwid,
        }
        for port in list_ports.comports()
    ]
    return jsonify({"ok": True, "ports": ports})


@app.post("/api/connect")
def connect_modbus():
    payload = request.get_json(silent=True) or {}
    if isinstance(payload, dict) and payload.get("connection_type") == "s7_tcp":
        try:
            cfg = parse_s7(payload)
        except ValueError as exc:
            return jsonify({"ok": False, "error": str(exc), "data": []}), 400
        try:
            return jsonify(execute_s7(cfg, read=False))
        except ConnectionError as exc:
            return jsonify({"ok": False, "error": str(exc), "data": []}), 502
    try:
        modbus_request = parse_request(request.get_json(silent=True) or {})
    except ValueError as exc:
        return jsonify({"ok": False, "error": str(exc)}), 400

    client = None
    try:
        client = open_client(modbus_request)
        if modbus_request.connection_type == "modbus_rtu_serial":
            target = f"{modbus_request.serial_port} @ {modbus_request.baudrate}-{modbus_request.word_length}{modbus_request.parity}{modbus_request.stop_bits}"
            mode = "Modbus RTU RS485"
        else:
            target = f"{modbus_request.ip}:{modbus_request.port}"
            mode = "Modbus TCP"

        return jsonify(
            {
                "ok": True,
                "message": f"Connected to {target}.",
                "mode": mode,
                "ip": modbus_request.ip,
                "port": modbus_request.port,
                "serial_port": modbus_request.serial_port,
                "device_id": modbus_request.device_id,
            }
        )
    except ConnectionError as exc:
        return jsonify({"ok": False, "error": str(exc)}), 502
    except OSError as exc:
        return jsonify({"ok": False, "error": f"Network error: {exc}"}), 502
    finally:
        if client:
            client.close()


@app.post("/api/read")
def read_modbus():
    payload = request.get_json(silent=True) or {}
    if isinstance(payload, dict) and payload.get("connection_type") == "s7_tcp":
        try:
            cfg = parse_s7(payload)
        except ValueError as exc:
            return jsonify({"ok": False, "error": str(exc), "data": []}), 400
        try:
            return jsonify(execute_s7(cfg, read=True))
        except ConnectionError as exc:
            return jsonify({"ok": False, "error": str(exc), "data": []}), 502
    try:
        modbus_request = parse_request(request.get_json(silent=True) or {})
    except ValueError as exc:
        return jsonify({"ok": False, "error": str(exc), "data": []}), 400

    function = FUNCTIONS[modbus_request.function_code]
    client = None

    try:
        client = open_client(modbus_request)

        reader = getattr(client, function["reader"])
        response = reader(
            address=modbus_request.protocol_address,
            count=modbus_request.length,
            slave=modbus_request.device_id,
        )

        if response.isError():
            return jsonify({"ok": False, "error": str(response), "data": []}), 502

        rows = format_values(modbus_request, response)
        return jsonify(
            {
                "ok": True,
                "function": function["label"],
                "start_address": modbus_request.start_address,
                "protocol_address": modbus_request.protocol_address,
                "address_mode": modbus_request.address_mode,
                "data": rows,
                "count": len(rows),
            }
        )
    except ConnectionError as exc:
        return jsonify({"ok": False, "error": str(exc), "data": []}), 502
    except ModbusException as exc:
        return jsonify({"ok": False, "error": f"Modbus error: {exc}", "data": []}), 502
    except OSError as exc:
        return jsonify({"ok": False, "error": f"Network error: {exc}", "data": []}), 502
    finally:
        if client:
            client.close()


if __name__ == "__main__":
    from waitress import create_server

    host = os.environ.get("MODBUS_HOST", "127.0.0.1")
    try:
        port = int(os.environ.get("MODBUS_PORT", APP_PORT))
        if not 1 <= port <= 65535:
            raise ValueError()
    except ValueError:
        raise SystemExit("MODBUS_PORT must be a number between 1 and 65535.")

    # Bind the actual server before announcing its URL, avoiding a probe/bind race.
    candidates = range(port, min(port + 100, 65536)) if "MODBUS_PORT" not in os.environ else [port]
    for candidate in candidates:
        try:
            server = create_server(app, host=host, port=candidate, threads=4)
            break
        except OSError as exc:
            if exc.errno != errno.EADDRINUSE:
                raise SystemExit(f"Could not start Modbus Utility: {exc}") from None
    else:
        raise SystemExit("Port unavailable. Close the running app or choose another port with MODBUS_PORT=8081 python app.py.")

    if candidate != port:
        print(f"Port {port} is already in use; using {candidate} instead.", flush=True)
    print(f"Modbus Utility: http://{host}:{candidate}", flush=True)
    try:
        server.run()
    except KeyboardInterrupt:
        pass
    finally:
        server.close()
