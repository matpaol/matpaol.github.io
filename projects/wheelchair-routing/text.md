title: Wheelchair routes in Brussels
summary: The shortest way is not always one you can roll on. We compared three ways to plan one you can. I built the map data, one of the planners and the comparison.
people: **Matteo Paolini**, in a team of four
context: Techniques of AI, ULB, 2026. Software
links: Code | https://github.com/francescagrasso02/TechniquesOfAI || Interactive map | ../../assets/wheelchair-scenario-1.html

@chart route.svg wide | Map of Brussels with a route from ULB to Gare du Midi | From ULB to Gare du Midi, on a street map with 24,680 nodes.

## The problem
A normal route planner looks for the shortest or the fastest way. In a wheelchair, a steep street, a high kerb or a narrow pavement can make that way useless.

## What I did
I built the part that everyone else's code stood on: downloading the map, adding the accessibility data to each street, and the settings. I also wrote the constraint-based planner and the program that runs the three planners on the same trips and compares them.

## How it works
The program downloads only the area around the start and the end from OpenStreetMap. Every stretch of street then gets its slope, width, kerbs, surface and wheelchair tags.

By default a route can't be steeper than 8% or narrower than 1.2 m. If no such route exists, the search area grows and the limits relax to 15% and 1.0 m. Some streets stay forbidden whatever happens.

We compared three planners on the same map: A*, a constraint-based one (CSP) and one based on Markov decision processes (MDP).

## Result
On eight trips across Brussels, A* and the MDP planner found a route every time, and the CSP planner seven times. To get there A* explored on average 19% of the nodes that Dijkstra's algorithm needs.

@chart astar-dijkstra.svg | Bar chart of the nodes explored on eight trips: A* explores between 8% and 37% of the nodes that Dijkstra's algorithm does | Nodes explored by A* and by Dijkstra's algorithm on the eight trips. A teammate wrote A* and this test.

## Limits
OpenStreetMap often doesn't say how wide a pavement is or how high the kerb is, and the planner can only be as good as that. Nobody has tried these routes in a wheelchair, so this is a prototype and not something to rely on in the street.
