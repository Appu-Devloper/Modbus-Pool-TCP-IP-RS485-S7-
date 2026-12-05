Modbus Utility 1.1.0 — Desktop edition

Launch Modbus Utility from Applications (macOS) or Start Menu (Windows).
The Herin startup screen opens, followed by a dedicated application window.
Help > Help Contents provides the offline user guide. Click v1.1.0 or
Help > About Modbus Utility for publisher and version details.
Help also includes release notes, privacy information and open-source licenses.
Support: sales@herin.in

Save configurations as JSON and export readings as CSV using system save dialogs.
Save work before quitting. Closing the app stops polling and its local server.
Windows requires Microsoft Edge WebView2 Runtime. Linux needs a supported
GTK/WebKit or Qt renderer. macOS uses the built-in WKWebView engine.

Modbus Utility - Windows User Guide
Herin Electronics

1. What This Software Does

Modbus Utility is used to test Modbus devices using:

- Modbus TCP
- Modbus RTU over RS485
- Siemens S7 TCP (DB, inputs, and markers)

It supports read functions:

- 01 Coil Status
- 02 Input Status
- 03 Holding Register
- 04 Input Register

2. Installation

Step 1: Download ModbusUtilitySetup-Windows.exe from your trusted publisher.
No ZIP extraction is required.

Step 2: Double-click:

ModbusUtilitySetup-Windows.exe

Step 3: Check the publisher shown by Windows before approving installation.
For a public release, expect a valid signature identifying your supplier.
Do not disable Windows security to install an unverified download.

Step 4: Follow the installer steps.

The installer will add Modbus Utility to the Start Menu. If selected during installation, it will also create a Desktop shortcut.

You do not need to install Python, Flask, pymodbus, pyserial, or any other dependency.

3. Starting The Software

Open from:

Start Menu -> Herin Electronics -> Modbus Utility

The software opens a dedicated desktop window. Its internal service is local to this computer.

No browser or terminal is needed to use the packaged application.

4. Modbus TCP Use

Select:

Connection type: Modbus TCP Server Remote

Enter:

- IP version: IPv4 or IPv6
- Remote host: device IP address
- Port: usually 502
- Device ID
- Timeout

Select the read function, start address, address mode, and length.

Then click Establish Connection. Changes to connection or read settings require a new connection check.

Use:

- Read Once
- Start Poll
- Stop

5. RS485 / Modbus RTU Use

Connect your USB-RS485 adapter before starting or before clicking Refresh Ports.

Select:

Connection type: Modbus RTU RS485 Serial

Click:

Refresh Ports

Select or type the serial port, for example:

COM3
COM4
COM5

Set these values exactly as configured in the device:

- Baud rate
- Word length
- Parity
- Stop bits
- Device ID
- Timeout

Click:

Establish Connection

For RS485, connection means the serial port opened successfully. The actual device/slave response is confirmed during Read Once or polling.

6. Address Mode

Exact address:

The software sends the address exactly as typed.

Display address (-1):

Use this when matching tools like ModScan or manuals that show 1-based addresses.

Example:

Start address: 8193
Address mode: Display address (-1)

The software sends protocol address 8192.

7. If Read Fails

Check:

- Device power
- Device ID
- Function code
- Start address
- Address mode
- Length
- Timeout
- For TCP: IP address and port 502
- For RS485: COM port, A/B wiring, baud rate, parity, stop bits

If polling fails, the software shows one red error dialog, stops polling, and disconnects.

8. Privacy

This software runs locally on your computer. It does not send device data or configuration files to any external server.

9. Support Information

Publisher:

Herin Electronics

Application:

Modbus Utility

10. Uninstalling

Open Windows Settings > Apps, find Modbus Utility, and choose Uninstall.

Siemens S7 TCP

Select Siemens S7 TCP and enter the PLC IP, port (usually 102), rack and slot.
For the example DB31.DBD8, choose Data block, DB number 31, byte offset 8,
REAL, value count 1. Default rack 0 / slot 1 and OP access must match your PLC.
Click Establish Connection, then Read Once or Start Poll. The computer connects
directly to the PLC; the Nano is not required. No writes or CPU controls are sent.

Monitoring and Export

The counters show read requests, valid responses, and read errors in the current
session. Export CSV downloads the latest successful read block with timestamp,
protocol, target, addresses, values and raw bytes. If a read fails, retained data
is marked stale. Changing read/connection settings clears the displayed results.
Stop prevents further polling; any current request finishes before settings unlock.
Use File > New to reset the session, or File > Save / Open to reuse a configuration.
