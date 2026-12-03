"""Read-only S7 communication for the desktop utility."""
import math
import struct

import snap7
from snap7.type import Area, Parameter

FORMATS = {"BYTE": (">B", 1, "B"), "INT": (">h", 2, "W"), "DINT": (">i", 4, "D"), "REAL": (">f", 4, "D")}


def parse_s7(payload):
    cfg = {"ip": str(payload.get("ip", "")).strip(),
           "area": str(payload.get("s7_area", "DB")),
           "type": str(payload.get("s7_type", "REAL"))}
    if not cfg["ip"]:
        raise ValueError("PLC host is required.")
    for key, default, low, high in [
        ("port", 102, 1, 65535), ("s7_rack", 0, 0, 7),
        ("s7_slot", 1, 0, 31), ("s7_connection", 2, 1, 2),
        ("s7_db", 31, 1, 65535), ("s7_offset", 8, 0, 65535),
        ("s7_count", 1, 1, 100)]:
        value = payload.get(key, default)
        try:
            number = int(value)
            if float(value) != number or not low <= number <= high:
                raise ValueError()
        except (TypeError, ValueError, OverflowError):
            raise ValueError(f"{key} must be an integer from {low} to {high}.") from None
        cfg[key] = number
    try:
        cfg["timeout"] = float(payload.get("timeout", 3))
    except (ValueError, TypeError):
        raise ValueError("Timeout must be a number.") from None
    if not 0.2 <= cfg["timeout"] <= 30:
        raise ValueError("Timeout must be between 0.2 and 30 seconds.")
    if cfg["area"] not in {"DB", "PE", "MK"} or cfg["type"] not in FORMATS:
        raise ValueError("Unsupported S7 area or data type.")
    if cfg["s7_offset"] + cfg["s7_count"] * FORMATS[cfg["type"]][1] > 65536:
        raise ValueError("S7 read extends beyond byte offset 65535.")
    return cfg


def execute_s7(cfg, read=False):
    client = snap7.Client()
    stage = "S7 connection / ISO setup / negotiation"
    try:
        for param in (Parameter.PingTimeout, Parameter.SendTimeout, Parameter.RecvTimeout):
            client.set_param(param, round(cfg["timeout"] * 1000))
        client.set_connection_type(cfg["s7_connection"])
        client.connect(cfg["ip"], cfg["s7_rack"], cfg["s7_slot"], tcp_port=cfg["port"])
        if not read:
            return {"ok": True, "message": "S7 connection and PDU negotiation succeeded. PLC data access is checked when reading."}
        stage = "S7 data read"
        fmt, width, suffix = FORMATS[cfg["type"]]
        raw = bytes(client.read_area(Area[cfg["area"]], cfg["s7_db"] if cfg["area"] == "DB" else 0,
                                     cfg["s7_offset"], width * cfg["s7_count"]))
        if len(raw) != width * cfg["s7_count"]:
            raise ValueError("Incomplete data response.")
        rows = []
        for i in range(cfg["s7_count"]):
            offset = cfg["s7_offset"] + i * width
            chunk = raw[i * width:(i + 1) * width]
            value = struct.unpack(fmt, chunk)[0]
            address = (f"DB{cfg['s7_db']}.DB" if cfg["area"] == "DB" else {"PE": "I", "MK": "M"}[cfg["area"]]) + suffix + str(offset)
            rows.append({"address": address, "protocol_address": offset,
                         "value": value if math.isfinite(value) else None,
                         "display": str(value), "hex": chunk.hex(" ").upper()})
        return {"ok": True, "function": f"S7 {cfg['type']}", "count": len(rows),
                "protocol_address": cfg["s7_offset"], "data": rows}
    except Exception as exc:
        raise ConnectionError(f"{stage} failed: {exc}") from exc
    finally:
        client.disconnect()
