title: Soft tentacle gripper
summary: Four hollow silicone fingers that curl around fruit when you pump air in. I designed the fingers and the mould, ran the simulations and did the 3D printing.
people: **Matteo Paolini**, in a team of five
context: Mechatronics project with Prof. Bram Vanderborght, VUB / ULB, autumn 2025. Built
links: Video | https://www.youtube.com/watch?v=5TBewZ9wyTY || Build guide | https://www.instructables.com/Tentacle-Robotic-Gripper/

@video tentacle-grasp.mp4 tentacle-grasp-poster.webp | The gripper closing around an apple and lifting it | The four fingers pick up an apple and let it go.

## The problem
Fruit is still mostly sorted by hand. It bruises easily and no two pieces have the same shape, so a rigid gripper either damages it or needs a new tool for each product. We had to build a cheap soft gripper that could lift a small fruit, about 200 g, on a simple robot arm.

## What I did
I designed the finger, the mould, the core inside it and the holder, ran the simulations and did all the 3D printing. The five of us worked out the concept together. The others helped with the casting and took care of the reports and presentations.

@image tentacle-sketches.webp half | Whiteboard with sketches of soft fingers, rigid fingers and arm layouts | First ideas on the whiteboard: silicone fingers moved by air, fingers driven by servos, and a few arms.

## How it works
Each finger has an air channel inside, closer to one side than the other. Under pressure the thin wall stretches more than the thick one, and the finger curls. How it curls depends on the shape of that channel, so I started there, with simulations in ANSYS. Printing a mould and casting a finger took about 12 hours, too long to find the shape by trial and error.

@row
@image tentacle-mk2.webp plain | First chamber layout and its simulation, with the wall bulging | mk2: the wall bulges and the finger hardly bends. Rejected.
@image tentacle-mk3.webp plain | Second chamber layout and its simulation, bending smoothly | mk3: large chambers, then smaller ones. It curls along its length.
@image tentacle-mk4.webp plain | Third chamber layout and its simulation | mk4: two chambers of almost the same size, to compare with mk3.
@end

The maker of Dragon Skin 20, the silicone we used, doesn't publish the kind of model the simulation needs, so I took the constants from online sources. They were never fitted to our own batch, and the student licence limits the size of the mesh. That is enough to choose between shapes, but not to predict the exact curve.

The mould is printed in PLA and screwed together, so it opens without tearing the finger and can be used again. Compressed air frees the silicone from the core. The finished fingers work at 0.5 bar.

@row
@image tentacle-mould-parts.webp plain | Drawing of the mould: the base, the core and the two halves | The drawing: base, core and halves of the mould.
@image tentacle-mold-printed.webp | Blue 3D-printed mould held in a hand | The mould, closed, with the core inside.
@video tentacle-casting.mp4 tentacle-casting-poster.webp | Silicone being poured into the mould | Pouring the silicone.
@image tentacle-cast-finger.webp | Translucent silicone finger on a table | A finger, out of the mould.
@video tentacle-inflate.mp4 tentacle-inflate-poster.webp | A finger curling as it is inflated | Air in, and the finger curls.
@end

**The holder took three versions.** In the first the air pressure blew the fingers off their connectors. The second gripped them from the outside too, but they sat too close together for larger objects. In the third they slide along a rail and are screwed in place, so the opening can be changed. For small fruit, 7.5 cm from the centre worked best.

**An Arduino runs everything.** It turns the servos of the arm and switches the pump and the valves through transistors, because its pins can't give enough current. The diode takes the voltage spike when a coil is switched off.

@row
@chart control.svg | Flow chart of the control: wait for a command, then move the arm if the angles are within the limits, switch the pump on if the fingers are not inflated yet, or switch it off to release | The control logic, as designed with a pump.
@chart circuit.svg | Circuit: an Arduino pin drives a MOSFET through a 1 kilo-ohm resistor, with 10 kilo-ohm to ground; the transistor switches a pump or a valve with a diode across it | One of the switching stages.
@end

If the power fails, the valve lets the air out and the fingers relax.

## Result
The prototype lifts an apple with its four fingers, on an arm with two joints. If one finger misses, the other three can still hold on. The shoulder needs 2.40 N·m, more than our servos can give directly, so it goes through a belt reduction. Each finger has its own connector and can be swapped without taking the gripper apart.

@image tentacle-prototype-arm.webp | The gripper on its two-joint arm, with the electronics on the base | The finished prototype, with the arm and the electronics.

@row
@image tentacle-robot-assembled.webp | The four fingers on their blue holder, seen up close | The fingers on their holder.
@image tentacle-exploded.webp plain | Exploded view of the gripper and of a single finger with its connector | The gripper taken apart and, on the right, one finger with its connector.
@end

## What went wrong
The core never sat quite in the centre of the printed mould, so one wall came out thicker than the other. For a finger that bends because its walls differ, that is the worst place to have an error. I would machine the mould, give the core a proper seat, and measure how much a real finger bends at each pressure.

The fingers were also less durable than we had hoped. We had no vacuum chamber to take the air bubbles out of the silicone, and we had to move the moulds around while it was still setting.

The rest had its own problems. None of the pumps we tried was good enough, so the gripper runs on the lab's compressed air. The shoulder needed a weight on it to stay still, and the right belts didn't arrive in time, so we made our own.
