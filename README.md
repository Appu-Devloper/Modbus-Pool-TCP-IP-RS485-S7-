# Modbus Utility

An industrial communication console by **Herin Electronics** for commissioning and inspecting Modbus TCP, Modbus RTU / RS485, and Siemens S7 devices. Configure a connection, read device data, monitor responses, and export captured values from one local desktop workspace.

The current version supports **Modbus TCP Server Remote**, **Modbus RTU RS485 Serial**, and **Siemens S7 TCP** read testing.

## Software showcase

### Communication workspace

A compact engineering workspace: device settings on the left, communication controls across the top, and a full-height data table on the right. Connection, read settings, and results remain visible together on desktop screens.

![Herin Electronics communication console showing Modbus TCP settings and the data monitor](docs/images/communication-console.png)

### Siemens S7 data monitoring

Read DB, input, and marker memory with decoded values and original bytes. This screenshot shows **actual app reads from a localhost S7 simulator**, using six example REAL values; it is not a physical-PLC validation or plant measurement. The simulator uses a temporary port; a PLC normally uses port 102.

![Siemens S7 monitor displaying six simulated REAL values with DB addresses and raw bytes](docs/images/s7-data-monitor.png)

### RS485 commissioning

Serial-port and line settings appear when Modbus RTU is selected. The COM3 entry below is illustrative; no serial device is connected in this screenshot.

![Modbus RTU RS485 configuration with serial settings](docs/images/rs485-configuration.png)

### Interface improvements

- Aligned parameter rows for TCP, RTU, and S7, with unrelated fields hidden.
- Compact session counters and a full-height monitor, with independent scrolling for settings and results.
- Read counters, response duration, timestamps, and explicit stale-data messages after failed reads.
- Controls lock during communication to prevent settings changing mid-request; Stop lets the current request finish.
- CSV export of the latest captured block, including protocol, target, capture time, addresses, values, and raw hex.
- JSON configuration save/open, keyboard focus indicators, labeled controls, and mobile/tablet layouts.
- Local assets only; no external fonts, scripts, or telemetry are required by the interface.

## Features

- Modbus TCP connection test before reading data
- Modbus RTU RS485 serial connection support
- Serial port listing for RS485 adapters
- IPv4 and IPv6 input modes
- Read functions:
  - `01 Coil Status`
  - `02 Input Status`
  - `03 Holding Register`
  - `04 Input Register`
- Read Once and continuous polling
- Poll count, valid response count, error count, and last response time
- Data table with display address, actual sent protocol address, value, and hex
- ModScan-compatible display address mode
- Configuration file support:
  - New
  - Open
  - Save
  - Save As
- Software-style UI with menu bar, toolbar, connection panel, read definition panel, monitor table, and status bar

## Current Scope

Implemented:

- Modbus TCP client reads
- Modbus RTU serial reads
- TCP connection check
- Serial port open check
- Configuration save/load in JSON
- IPv4/IPv6 address input validation

Not implemented yet:

- Persistent backend connection pooling
- Write coil/register functions

## Requirements

- Python 3.10 or newer
- macOS, Linux, or Windows
- Network access to the Modbus TCP device

Python packages are listed in:

```text
requirements.txt
```

## Setup

From the project folder:

```bash
cd "/Users/vismaya/herin/P4 Nano MOD Scan"
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

If the virtual environment already exists, only activate it:

```bash
cd "/Users/vismaya/herin/P4 Nano MOD Scan"
source .venv/bin/activate
```

## Run

Use the virtual environment Python:

```bash
.venv/bin/python app.py
```

Then open:

```text
http://127.0.0.1:8080
```

The app uses Waitress and binds to `127.0.0.1` by default, with the Flask debugger disabled. Device traffic originates from this computer; local browser access does not prevent the backend from reaching a network PLC.

For the desktop launcher, which opens the browser and chooses an available port automatically:

```bash
.venv/bin/python desktop_launcher.py
```

For an explicitly configured trusted-LAN deployment:

```bash
MODBUS_HOST=0.0.0.0 MODBUS_PORT=8080 .venv/bin/python app.py
```

The utility has no user authentication or TLS. Keep the default local binding for desktop installations. Shared deployments require access control, TLS termination, and network restrictions appropriate to the installation; do not expose this commissioning tool directly to the internet. This UI update does not constitute industrial certification or validation against your installed devices.

## If Port 8080 Is Already In Use

Starting with `python app.py` automatically tries ports 8080–8179 and prints
its actual URL. Open the URL shown in the terminal. It leaves existing processes running.

To choose a specific port:

```bash
MODBUS_PORT=8081 .venv/bin/python app.py
```

An explicitly selected port is used exactly; if it is occupied, the app prints
a short error. Stop a copy you started in another terminal with Ctrl+C.

## Network setup reminder (TCP and S7)

Selecting Modbus TCP or Siemens S7 shows a network setup dialog once per protocol
per page session. For the initially selected TCP mode, it appears on the first
Establish Connection attempt. Close the reminder, check the adapter settings,
and click Establish Connection again. Reopen it using **Network / static IP setup**.
RS485 does not show the network reminder.

For a direct connection, the computer running the app and the device need
compatible subnet settings. Example: device `192.168.1.10`, computer
`192.168.1.20`, both with mask `255.255.255.0`. Use an unused computer IP;
never duplicate the device IP. Configure a static address in the operating
system if needed. DHCP is fine when it already provides a suitable address;
routed networks can also work. The app does not change or verify adapter settings.

## Basic Use

1. Enter the device details:
   - Connection type: `Modbus TCP Server Remote`
   - IP version: `IPv4` or `IPv6`
   - Remote host: device IP address
   - Port: usually `502`
   - Device ID: usually `1`
   - Timeout seconds: usually `3` to `5`

2. Click:

```text
Establish Connection
```

3. After successful connection, use:

```text
Read Once
```

or:

```text
Start Poll
```

4. Click:

```text
Stop
```

to stop continuous polling.

## RS485 / Modbus RTU Use

1. Connect the USB-RS485 adapter to the computer.

2. Wire RS485 correctly:

```text
A / D+  -> device A / D+
B / D-  -> device B / D-
GND     -> device GND if required
```

3. Select:

```text
Connection type: Modbus RTU RS485 Serial
```

4. Click:

```text
Refresh Ports
```

5. Select or type the serial port, for example:

```text
/dev/cu.usbserial-xxxx
/dev/ttyUSB0
COM3
```

6. Set the serial configuration to match the device:

```text
Baud rate
Word length
Parity
Stop bits
Device ID
Timeout
```

7. Click:

```text
Establish Connection
```

For RS485, this confirms the serial port can be opened. Actual slave response is confirmed when you click `Read Once` or `Start Poll`.

8. Use the same read functions:

```text
01 Coil Status
02 Input Status
03 Holding Register
04 Input Register
```

## Address Mode

The app has two address modes:

```text
Exact address
Display address (-1)
```

Use `Exact address` when you want to send the address exactly as typed.

Use `Display address (-1)` when matching tools like ModScan or manuals that show 1-based display addresses.

Example:

```text
Start address: 8193
Address mode: Display address (-1)
```

The app displays:

```text
Address: 8193
Sent address: 8192
```

This matches the common Modbus behavior where human-readable addresses are 1-based, but protocol addresses are 0-based.

## Function Codes

### 01 Coil Status

Reads coil/output bits.

Values are shown as:

```text
1 = ON
0 = OFF
```

### 02 Input Status

Reads digital input bits.

Values are shown as:

```text
1 = ON
0 = OFF
```

### 03 Holding Register

Reads holding registers.

Values are shown as decimal and hex.

### 04 Input Register

Reads input registers.

Values are shown as decimal and hex.

## Configuration Files

The UI can save and open JSON configuration files.

Use:

```text
Save
```

or:

```text
Save As
```

to download the current settings.

Use:

```text
Open
```

to load a saved configuration.

Changing any connection/read field resets the connection state. Click `Establish Connection` again before reading.

## Build As Downloadable Software

The refreshed macOS Apple Silicon package is `release/ModbusUtility-Darwin-arm64-UI.zip`.
It includes the updated interface and S7 support, and was smoke-tested against the
local S7 simulator. It is not Developer ID signed or notarized. Older archives
are not the result of this UI build. Windows and Linux packages require rebuilding
on their target platforms.


This project can be packaged as a desktop-style application using PyInstaller.

The packaged app starts a local server internally and opens the UI in the user's default browser. Users do not need to manually run Flask.

### Build On macOS / Linux

From the project folder:

```bash
chmod +x build_app.sh
./build_app.sh
```

The zip file will be created in:

```text
release/
```

Example:

```text
release/ModbusUtility-Darwin-arm64.zip
```

### What To Share

Send the generated zip file to users.

The user should:

1. Extract the zip.
2. On macOS, drag `Modbus Utility.app` into Applications and open it there.
3. On Linux, open the `ModbusUtility` folder and run `ModbusUtility`.

The app opens:

```text
http://127.0.0.1:8080
```

automatically in the browser.

### Windows: Create the Installer ZIP

Perform these steps on the Windows computer used to build the release.
Internet access is needed while downloading the build dependencies.

1. Install 64-bit Python 3.12 from https://www.python.org/downloads/windows/.
   Enable **Add Python to PATH** in the installer.
2. Install **Inno Setup 6** from https://jrsoftware.org/isdl.php using its
   default installation location.
3. Copy the project to Windows, or extract
   `ModbusUtility-Windows-Build-Kit.zip` with **Extract All**.
4. Open the extracted project folder and double-click **BUILD_WINDOWS.bat**.
   Keep the window open until it reports that the user download ZIP was created.
   The first build downloads Python dependencies and may take several minutes.
5. Open the `release` folder. Share **ModbusUtility-Windows-Installer.zip**
   with users by email, a download link, or a USB drive.

Alternatively, open PowerShell in the extracted project folder and run:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\build_windows.ps1
```

Successful builds produce:

```text
release/
  ModbusUtilitySetup-Windows.exe
  ModbusUtility-Windows-Installer.zip
```

The installer ZIP contains `ModbusUtilitySetup-Windows.exe` and `README.txt`.
The build-kit ZIP contains source and build tools; it is for the person creating
releases. Give end users the **Installer.zip** generated on Windows.

If a build fails, read the error in the window, correct it, and run
`BUILD_WINDOWS.bat` again. If Python is not found, reinstall Python with
**Add Python to PATH**, then reopen the build window. If Inno Setup is not found,
install Inno Setup 6 in its default location. Do not distribute an older ZIP
as the result of a failed build.

### Windows: Steps for Users Installing the Software

1. Save `ModbusUtility-Windows-Installer.zip` on your computer.
2. Right-click the ZIP and choose **Extract All**.
3. Open the extracted folder and double-click **ModbusUtilitySetup-Windows.exe**.
4. Approve the administrator prompt and follow the installation wizard.
5. Select **Create a desktop shortcut** if wanted, then complete installation.
6. Open **Modbus Utility** from the Start Menu or the desktop shortcut.
   The interface opens in your default browser automatically.

Python and application dependencies are included. End users do not need to
install Python or Inno Setup, or run commands. A USB-RS485 adapter may require
its manufacturer's Windows driver.

To uninstall, open Windows **Settings > Apps**, find **Modbus Utility**, and
choose **Uninstall**.

The installer creates a Program Files installation, Start Menu shortcuts,
an optional desktop shortcut, and an uninstaller. Windows builds must be
created and tested on Windows; the macOS ZIP cannot run on Windows.

### Notes

- For RS485, the app must run on the computer where the USB-RS485 adapter is connected.
- For Modbus TCP, the app must run on a computer that can reach the device network.
- macOS Gatekeeper may warn users because the app is not code-signed.
- For commercial distribution, code-sign and notarize the macOS build.

## Troubleshooting

### Flask Says `ModuleNotFoundError: No module named 'flask'`

You are running outside the virtual environment.

Use:

```bash
cd "/Users/vismaya/herin/P4 Nano MOD Scan"
source .venv/bin/activate
.venv/bin/python app.py
```

### Browser Opens, But Device Connection Fails

Check if the device is reachable:

```bash
ping 192.168.1.7
```

Check if Modbus TCP port is open:

```bash
nc -vz 192.168.1.7 502
```

Expected success:

```text
Connection to 192.168.1.7 port 502 succeeded
```

### `POST /api/read 502`

This means the browser can reach the Flask app, but the Flask app cannot read from the Modbus device.

Common causes:

- Device IP is wrong
- Device is offline
- Port `502` is closed
- Modbus TCP server is disabled
- Another tool like ModScan is already connected
- Device allows only one client at a time
- Poll interval is too fast

Try:

```text
Poll interval ms: 2000
Timeout seconds: 5
```

Also close ModScan while testing this app.

### Values Are All `0`

The connection is working, but the selected function/address range may not contain active data.

Try:

- Confirm function code matches ModScan
- Use `Display address (-1)`
- Check nearby addresses
- Increase length temporarily

## Project Files

```text
app.py                  Flask backend and Modbus TCP/RTU logic
desktop_launcher.py     Packaged app launcher
ModbusUtility.spec      PyInstaller package definition
build_app.sh            macOS/Linux build script
build_windows.ps1       Windows build and installer script
installer_windows.iss   Inno Setup installer definition
README_USER_WINDOWS.txt Windows end-user guide included in release zip
README_USER_MAC_LINUX.txt macOS/Linux end-user guide included in release zip
requirements.txt        Python dependencies
templates/index.html    Main UI
static/app.js           Frontend behavior
static/style.css        Application styling
logo.png                Herin Electronics logo
README.md               Project documentation
```

## RS485 Notes

RS485 / Modbus RTU is implemented using:

```text
pyserial
pymodbus.client.ModbusSerialClient
```

If the serial port opens but reads fail, check:

- A/B wiring polarity
- Baud rate
- Parity
- Stop bits
- Device ID
- Device power
- RS485 adapter driver
- Whether another program already opened the serial port

## Siemens S7 TCP

Install the updated dependencies with `.venv/bin/pip install -r requirements.txt`,
then restart the app. Select **Siemens S7 TCP** in Connection type.

The default S7 read matches the supplied Nano example: TCP port 102, rack 0,
slot 1, OP connection type, DB31 byte offset 8, REAL, one value. Enter the actual
PLC IP (the example is 192.168.1.10). Establish Connection checks S7 setup and PDU
negotiation; Read Once checks access to the selected data. Start Poll repeats
reads at the configured interval. Each request opens and closes its connection.
Errors distinguish connection/setup from data-read failures; ISO and negotiation
are reported together rather than as separate hardware trace stages.

Select Data block, Inputs, or Markers and BYTE (unsigned 8-bit), INT (signed
16-bit), DINT (signed 32-bit), or REAL (IEEE-754). Offsets are zero-based bytes;
count means consecutive values of the chosen type. Results include the S7
address, byte offset, decoded value, and original bytes in PLC big-endian order.
For IB0 choose Inputs / BYTE / offset 0 / count 1. For MW90 choose Markers / INT /
offset 90. DB number is ignored for inputs and markers. Settings are included in
saved JSON configurations. No PLC writes or CPU start/stop commands are issued.

This mode reads a configured PLC, like the Nano's S7 mode. It does not discover
IP ranges, automatically identify accessible DBs, configure the Nano, or import
the 29-point table (the supplied README does not contain that table). The host
computer must be able to reach the PLC. PLC absolute-address access must be
configured appropriately; a connection success alone does not prove DB access.
Units and scaling must be confirmed from the PLC map.

Implementation uses [python-snap7](https://python-snap7.readthedocs.io/en/latest/API/client.html).
Run `.venv/bin/python -m unittest discover -s tests -v` to check validation,
decoding, cleanup, and actual S7 exchanges with a localhost simulator. These
checks do not validate a physical PLC. Existing release archives must be rebuilt
to include S7 support.

## UI verification and screenshots

The screenshots above are generated from the running application, not design mockups.
To regenerate them and exercise the browser workflow, install the optional test tooling
and have Google Chrome available:

```bash
.venv/bin/pip install playwright
.venv/bin/python tests/capture_ui.py
```

The script starts a temporary localhost web server and S7 simulator, checks S7
reads, polling/stop behavior, CSV download, configuration save/open, errors,
protocol-specific settings, and mobile/tablet overflow, then saves screenshots
under `docs/images/`. It does not contact your PLC or an RS485 adapter.

Before distributing a release, rebuild the desktop package with the existing
platform build scripts. Test against the intended PLC / register map and serial
hardware. Windows installers must be built and verified on Windows.
