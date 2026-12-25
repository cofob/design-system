Time: about 40 minutes for one station. You need the parts from [Parts for one station](#note/parts).

## Before you start

- [ ] Case with display window
- [ ] Board with connectors
- [ ] Full battery
- [ ] USB cable

Write the station number on the inside of the case. The number is also in the configuration.

## Install the firmware

Connect the board with the USB cable, and then run:

```sh
make flash PORT=/dev/ttyUSB0
make monitor
```

The monitor must show the station number and the first values. The recording [flash-station.cast](#file/flash-station) shows a complete run.

### If the port is missing

1. Try another cable. Some cables have no data lines.
2. Hold the button `BOOT` while you connect the board.

## Connect the sensors

| Sensor      | Connector | Pin |
| ----------- | --------- | --- |
| Temperature | J2        | I2C |
| Wind        | J3        | 4   |
| Rain        | J4        | 5   |

![Wiring of the board and the sensors](files/wiring)

## Test

### Wind

Turn the sensor by hand. The value must change after one second.

### Rain

Move the gauge ten times. The value must be 2.0 mm.

### Radio

Go 100 m away and look at the page of the station. A new value must come each minute.

## Close the case

Tighten the four screws in a cross pattern. Do not use a power tool: the plastic breaks at 1.2 Nm.
