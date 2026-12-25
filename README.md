# Two-servo walker

<img src="images/walking.gif" width="720" alt="A four-legged walker crosses a desk on two arched pairs of legs, rocking gently as it goes">

A four-legged desk robot with only two servos. Each servo swings one arch with a foot at each end. It runs from a USB cable, and you steer it from your computer's keyboard.

**Nobody has printed or walked it yet.** The motion and the speeds here come from simulation. Have someone qualified check the design and wiring before you rely on it.

**[Build it](BUILD.md)**: 10 steps with pictures, about 28 g of filament.

## How two servos make it walk

Each servo's shaft leans 18° toward the middle of the robot. So one swing moves one foot of the pair forward and down, while the other goes back and up. Both servos keep the same rhythm, 140° out of step.

| Move | What the servos do | In simulation, at 1.2 steps a second |
|---|---|---|
| Forward or back | Both swing 28° each way | About 85 mm a second |
| Curve | The middle of each swing shifts 15°, opposite ways | About 75 mm a second, turning 10° a second |
| Turn on the spot | A small swing, plus a second one twice as fast | About 16 to 20° a second |

The simulations covered slick and grippy desks, small servo errors, a slight slope and a light pull from the cable. It never fell over.

## What you need

- 2 SG90-size servos, the ordinary 180° kind, with the horns and screws from their bags
- 1 small board: LOLIN S3 Mini, LOLIN S3 Mini Pro, D1 mini or a plain ESP32
- 1000 µF capacitor, 6.3 V or more
- 5 V USB supply, 2 A or more
- Thin, floppy USB cable, 1 m or longer
- 1 mm double-sided foam tape, 4 small zip ties and heat-shrink tube

## Print

| File | What's in it |
|---|---|
| [two-servo-walker.3mf](print/two-servo-walker.3mf) | Everything: one frame and two leg pairs |
| [chassis_x1.stl](print/chassis_x1.stl), [leg_pair_x2.stl](print/leg_pair_x2.stl) | The same parts on their own. Print two leg pairs. |

## Drive it

Load the program from [firmware](firmware), open the serial monitor and use these keys:

| Key | Does |
|---|---|
| `w` `s` | Forward, back |
| `a` `d` | Turn left, turn right |
| `q` `e` | Curve left, curve right |
| `z` `c` | Curve while backing up |
| Space | Stop |
| `t` | Test the servos |
| `f` `F` `r` `R` | Trim the front and rear legs |
| `+` `-` | Faster, slower |

It stops by itself 8 seconds after the last key. It can't see the edge of the desk, so stay with it.

## Run the simulation

`sim/` needs only [Node](https://nodejs.org). `node sim/verify.mjs` works out the speeds again, and `node sim/check_firmware.mjs` walks the exact steps in the firmware.

## The design files

`design/` holds the source of every part as plain text: the sizes, shapes and how they fit together. The parts were designed with Claude in its 3D Builds tool, and the text is written for that tool. To print, you only need the files in `print/`.

## License

[MIT](LICENSE). Build it, change it, share it.
