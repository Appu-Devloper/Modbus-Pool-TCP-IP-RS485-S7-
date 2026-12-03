Modbus Utility - macOS / Linux User Guide
Herin Electronics

1. What This Software Does

Modbus Utility is used to test Modbus devices using:

- Modbus TCP
- Modbus RTU over RS485

It supports read functions:

- 01 Coil Status
- 02 Input Status
- 03 Holding Register
- 04 Input Register

2. Installation

Step 1: Extract the downloaded zip file.

On macOS:

Step 2: Drag Modbus Utility.app to Applications.

Step 3: Open Modbus Utility from Applications.

On Linux:

Step 2: Open the extracted ModbusUtility folder.

Step 3: Run:

ModbusUtility

On macOS, if the system blocks the app because it is from an unidentified developer:

- Right-click Modbus Utility.app
- Click Open
- Confirm Open

You do not need to install Python, Flask, pymodbus, pyserial, or any other dependency.

3. Starting The Software

When ModbusUtility starts, it opens the user interface in your default browser.

Default address:

http://127.0.0.1:8080

If port 8080 is already busy, the software automatically uses another free port and opens the correct address.

4. Modbus TCP Use

Select:

Connection type: Modbus TCP Server Remote

Enter:

- IP version: IPv4 or IPv6
- Remote host: device IP address
- Port: usually 502
- Device ID
- Timeout

Click:

Establish Connection

Then select the read function, start address, address mode, and length.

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

Select or type the serial port.

macOS examples:

/dev/cu.usbserial-xxxx
/dev/cu.usbmodemxxxx

Linux examples:

/dev/ttyUSB0
/dev/ttyACM0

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
- For RS485: serial port, A/B wiring, baud rate, parity, stop bits

If polling fails, the software shows one red error dialog, stops polling, and disconnects.

8. Privacy

This software runs locally on your computer. It does not send device data or configuration files to any external server.

9. Support Information

Publisher:

Herin Electronics

Application:

Modbus Utility
