# Build the two-servo walker

You need a small crosshead screwdriver, a soldering iron, flush cutters and a 3D printer. The shopping list is in the [README](README.md#what-you-need).

This hasn't been printed or walked yet. Have someone qualified check the design and wiring before you rely on it.

## Before you print

- **Measure your servos.** The holder is drawn for a 22.8 × 12.2 mm case, with 15.9 mm from its base to the ears. Clones vary. If yours differ by more than 0.3 mm, the frame needs changing first.
- **Check the horn.** The leg's pocket suits a straight two-arm horn 32 mm long and 5.8 mm wide at the middle. If yours is longer, trim its tips.

<img src="images/parts.png" width="620" alt="The printed parts: one frame and two leg pairs">

Print one frame and two leg pairs in PLA or PETG: 0.2 mm layers, 3 walls, 25% infill, no supports. Leave them lying the way the file has them.

## Put it together

The part you're adding is in color. Parts already in place are pale.

### 1. Stick the board to its mast

<img src="images/step-01.png" width="620" alt="Stick the board to its mast">

- USB socket up. Then run a zip tie through the slots at each end of the board.

### 2. Drop in the front servo

<img src="images/step-02.png" width="620" alt="Drop in the front servo">

- The shaft goes at the outer end, and the wire comes out under the nose.

### 3. Drop in the rear servo

<img src="images/step-03.png" width="620" alt="Drop in the rear servo">

- The same way, with its shaft at the outer end.

### 4. Screw the servos down

<img src="images/step-04.png" width="620" alt="Screw the servos down">

- Use the pointed screws from the servos' bags. Stop when they are snug.

### 5. Wire the servos to the board

<img src="images/wiring.png" width="620" alt="Both red wires and the capacitor go to 5V. Both brown wires and the striped side of the capacitor go to G. The orange wires go to the front and rear pins.">

| Board | Front servo, orange | Rear servo, orange |
|---|---|---|
| LOLIN S3 Mini | 13 | 10 |
| LOLIN S3 Mini Pro | 13 | 14 |
| D1 mini (ESP8266) | D5 | D6 |
| Plain ESP32 board | 25 | 26 |

- Both red wires go to 5V and both brown to G. The orange wires go to the front and rear pins for your board, in the table above. Solder the capacitor across 5V and G, with its striped side to G. Tie the wires flat, clear of the legs.

### 6. Load the firmware and center the servos

- [Load the program](#load-the-program) over the USB cable. Both servos move to the middle and hold. Leave the power on for the next two steps, and keep fingers clear of the horns.

### 7. Screw a horn into each leg pair

<img src="images/step-07.png" width="620" alt="Screw a horn into each leg pair">

- The horn's flat side goes into the pocket, with two small screws from below. Snip off any tip that comes through the top.

### 8. Press the legs on, square to the body

<img src="images/step-08.png" width="620" alt="Press the legs on, square to the body">

- The thick hub faces outward, and the legs sit toward the middle. The splines allow only certain angles, so take the nearest and trim the rest in the firmware.

### 9. Fit the middle screws

<img src="images/step-09.png" width="620" alt="Fit the middle screws">

- Through the hole in each hub. Unplug the USB cable first.

### 10. Test it, then let it walk

<img src="images/step-10.png" width="620" alt="Test it, then let it walk">

- Type `t` in the serial monitor. Seen from above, the front legs and then the rear legs should turn counterclockwise. If they turn the other way, set `SERVO_SIGN` to -1 in `firmware/src/main.cpp`. Hang the cable in a loose loop from above, and stay close: it doesn't sense the edge of the desk.

## Load the program

The program is a [PlatformIO](https://platformio.org) project. Name your board after `-e`:

```
cd firmware
pio run -e s3_mini -t upload
pio device monitor
```

| Board | Name |
|---|---|
| LOLIN S3 Mini | `s3_mini` |
| LOLIN S3 Mini Pro | `s3_mini_pro` |
| D1 mini (ESP8266) | `d1_mini` |
| Plain ESP32 board | `esp32dev` |

## If something isn't right

- **The board resets when it walks.** The servos are pulling its power down. Use a 2 A supply. If that isn't enough, feed the servos' red and brown wires straight from a USB breakout board, and keep the grounds joined.
- **It turns when it should walk straight.** Trim the legs with `f` `F` (front) and `r` `R` (rear).
- **It barely moves.** Look at the cable first. A stiff one can hold it back. Hang a loose loop from above.
- **It slips.** Put a 7 mm piece of heat-shrink on each foot.
