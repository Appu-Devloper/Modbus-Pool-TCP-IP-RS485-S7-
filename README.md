# Modbus Utility

An industrial communication console by **Herin Electronics** for commissioning and inspecting Modbus TCP, Modbus RTU / RS485, and Siemens S7 devices. Configure a connection, read device data, monitor responses, and export captured values from one local desktop workspace.

The current version supports **Modbus TCP Server Remote**, **Modbus RTU RS485 Serial**, and **Siemens S7 TCP** read testing.

## Desktop release 1.1.0

The packaged application opens its own desktop window, with the Herin app icon,
a startup screen, native Help menu, and confirmation before quitting. Closing
it stops the local server. Version 1.1.0 (build 110) appears in About, the visible
version button, macOS bundle information, and Windows executable metadata.

Help includes offline TCP, RS485 and S7 guides, troubleshooting, support contact,
release notes, privacy information and bundled third-party licenses. JSON and CSV
saves use the system file dialog; save your work before quitting.

![Desktop About screen](docs/images/desktop-about.png)
![Desktop startup screen](docs/images/desktop-startup.png)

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

For the desktop launcher, which opens a native window and chooses an available local port automatically:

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

## Build As Installable Software

Users download one file, with Python and dependencies included:

- **Windows:** open `ModbusUtilitySetup-Windows.exe`, follow the wizard, then
  launch from Start Menu. Includes optional desktop shortcut and uninstall via
  Settings > Apps. Installation requires administrator permission; launch from
  the normal Start Menu account.
- **macOS:** open `ModbusUtility-1.1.0-macOS-<architecture>.dmg`, drag **Modbus Utility**
  into **Applications**, eject the disk image, then launch from Applications.

The interface opens in its own desktop window. The desktop launcher binds only to
127.0.0.1; installation does not add firewall exceptions or a system service.

### Windows builds

Build on 64-bit Windows with 64-bit Python 3.12 and Inno Setup 6 installed.
Double-click `BUILD_WINDOWS.bat` to produce an explicitly `UNSIGNED` test installer.
For a signed release, install Windows SDK SignTool, put `signtool.exe` on PATH,
and provision your trusted code-signing certificate in the current user's
certificate store (with access to its hardware/provider-backed private key):

```powershell
.\build_windows.ps1 -SignedRelease -CertificateThumbprint YOUR_40_HEX_THUMBPRINT
```

The script signs the application and configures Inno to sign setup and its
uninstaller with SHA-256 and a timestamp. Signing or installer verification
failure stops publication. Share the newly generated `.exe` and `.exe.sha256`
from `release/` directly; no ZIP extraction is necessary.

### macOS builds

Run `./build_app.sh` on the target Mac architecture to create an `UNSIGNED` test
DMG. For public distribution, provision a Developer ID Application certificate
and its private key in Keychain, install Xcode command-line tools, and configure
a `notarytool` keychain profile. Then run:

```bash
SIGNED_RELEASE=1 \
MACOS_SIGN_IDENTITY="Developer ID Application: Your Company (TEAMID)" \
MACOS_NOTARY_PROFILE="your-notary-profile" ./build_app.sh
```

This enables hardened runtime signing through PyInstaller, submits the app and
DMG to Apple for notarization, staples the tickets, and validates the result
before copying it to `release/`. Build and test separately for Apple Silicon and
Intel Macs. Linux still produces a portable ZIP.

### Release security and validation

Signing requires real publisher credentials; these are not included in this
repository. Never commit private keys or passwords. Unsigned builds are for
internal testing. Do not ask users to disable antivirus or Gatekeeper.
Signing establishes publisher identity and integrity; it does not guarantee
absence of vulnerabilities or eliminate every operating-system warning.

Before distribution, test install, launch, upgrade, and uninstall on clean target
systems. On Windows verify the installed app and `unins000.exe` with
`signtool verify /pa /all /tw <path>`. Check publisher details, and test TCP,
RS485 and S7 against intended equipment. Publish checksums over your trusted
download channel. Older release archives do not include the 1.1.0 desktop improvements. Use the versioned 1.1.0 artifact after rebuilding.
Dependencies and application security still need review before a public release;
this packaging change is not a full security audit or industrial certification.

References: [Microsoft signing guidance](https://learn.microsoft.com/en-us/windows/win32/seccrypto/using-signtool-to-sign-a-file),
[Inno signed uninstallers](https://jrsoftware.org/ishelp/topic_setup_signeduninstaller.htm),
and [Apple notarization](https://developer.apple.com/documentation/security/notarizing-macos-software-before-distribution).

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

### Desktop verification

Run `python tests/smoke_desktop.py` on macOS to exercise the actual native renderer,
Help/About dialogs, file-save bridge and server shutdown. This test briefly opens
an app window and captures its content to `docs/images/desktop-*.png`.
Run `python -m unittest discover -s tests -v` for API, decoding and save validation.

The desktop renderer is pywebview (WKWebView on macOS). Windows requires the
Microsoft Edge WebView2 runtime; Linux requires a supported GTK/WebKit or Qt
renderer. Validate prerequisites on clean target systems before distributing.
Browser mode (`python app.py`) remains available for development.
Desktop mode rejects other Host/Origin values. Its script policy permits local
scripts and the dynamic function generation required by pywebview's native bridge;
inline scripts and remote script sources remain blocked. Browser mode retains
its stricter script policy. The bridge only saves JSON/CSV to a user-selected path.
