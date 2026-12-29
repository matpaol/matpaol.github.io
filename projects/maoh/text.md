title: Dual-arm object handover
summary: Two Franka Panda arms pass a cube in mid-air, because neither can reach both tables.
people: **Matteo Paolini**
context: Robotics II with Prof. Tom Verstraten, VUB, 2025–26. Simulation

@video maho-handover.mp4 maho-handover-poster.jpg controls | Two simulated arms pick up, pass and put down a cube | The whole sequence in Drake, in real time.

## The problem
The cube starts on a stand that only the first arm can reach and has to end on one that only the second can reach. Pushing it or sliding it across was not allowed. The arms have to meet somewhere in between, pass the cube without dropping it, and stay out of each other's way.

## What I did
I wrote the code: the search for the meeting point, the inverse kinematics, the motion planning, the controllers and the logic that keeps the two arms in step.

## How it works
@row
@image maho-pick.webp | The first arm picking up the cube | The first arm picks up the cube.
@image maho-meet.webp | The two hands facing each other with the cube between them | They meet, and both hold it for a moment.
@image maho-place.webp | The second arm putting the cube on its target | The second arm puts it down.
@end

**Where to meet.** Before anything moves, a script goes through a grid of points between the arms, 5 cm apart. For each one it checks that both arms can get there with their hands facing each other. Many can, so it keeps the one that leaves the joints furthest from their limits: about 60 degrees for the tightest of them. An arm close to a limit has no room left to correct itself.

@image maoh-workspace.webp half | Coloured points between the two arms | The grid of points. Green ones are comfortable for both arms; towards red, a joint gets close to its limit or can't get there. The blue one was chosen.

**Who does what.** One state machine with 13 states tells both arms what comes next, so they always arrive at the exchange together. Each arm then follows its own path with its own controller.

**When to plan.** Near the exchange the arms are close, so there I use a proper planner, RRT-Connect from OMPL, which keeps each arm at least 2 cm from everything else on the way. In open space a direct movement is enough, and it saves computing time.

**How to hold the cube.** The cube is attached to the hand in software, with a clear rule for who owns it. At the exchange the ownership passes from the first arm to the second. This keeps the simulation stable and let me focus on the coordination.

## Result
The two arms complete the whole sequence in about 20 seconds: pick, meeting, exchange and place, with the cube on its target at the end.

## What comes next
I'd like to bring real contact between the fingers and the cube into the simulation, and start the cube from many different positions.

**Want to help make this project cooler?** [Write to me](../../#home).
