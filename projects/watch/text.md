title: A line for a million watch cases a year
summary: We redrew an aluminium smartwatch case and designed, on paper, the line to machine it.
people: **Matteo Paolini**, in a team of two
context: Manufacturing studies, UNIVPM, spring 2025. A study on paper

@image watch-case-drawing.webp plain | Technical drawing of the case with sections and tolerances | Our drawing of the case. ±0.01 mm on the precise fits, ±0.1 mm on the walls.

## The problem
Take a product everybody knows, the Apple Watch case, and work out how to make a million of them a year: which machines, how many, in what order, at what cost.

## What we did
Only the outside of the case is public. We worked out the inside from teardown photos, redrew it in Siemens NX and gave each surface a tolerance that suits its job. Then came the process plan, the tools, the capacity and a cost model. The two of us shared all of it.

@row
@image watch-case-front.webp plain | Model of the case, front | The case, redrawn.
@image watch-case-side.webp plain | Model of the case, side | The crown and button side.
@end

## How it works
A laser cuts each aluminium sheet into three panels, with 608 blanks per panel. The inside is milled while the blanks are still joined together, so the panel itself holds the parts and there is no need to clamp them one by one.

@row
@image watch-panel.webp plain | Drawing of a panel with 608 blanks | One panel, with 608 blanks.
@end

@row
@image watch-m-roughing.webp plain | Blank after the first rough milling | The first, rough milling.
@image watch-m-internal.webp plain | Blank with its cavity milled | The cavity, finished.
@end

After that each blank is cut out and clamped in a vice we designed for it. The outside, the strap slots, the crown and the button are machined there. The last step is half an hour of tumbling with plastic cones, which smooths the surface and leaves the edges alone.

@row
@image watch-vice.webp plain | Blank clamped in a custom vice | The custom vice.
@image watch-m-contour.webp plain | Outer contour being machined on a blank | The outside.
@end

@row
@image watch-m-strap.webp plain | Case with the slots for the strap | The strap slots.
@image watch-m-pockets.webp plain | Side of the case with the seats of the crown and the button | The crown and the button.
@end

## Result
On paper, a million cases a year takes one laser cutter, 89 milling machines and one tumbler. The slow step is milling the cavity. Instead of adding machines for it, we split the year into four periods and moved the machines from one operation to the other.

@chart schedule.svg | Chart of how the 89 machines are divided over four periods: all on the cavity, then 70% on the cavity and 30% on the outside, then all on the cavity, then all on the outside | The same 89 machines, divided differently in each period.

## Limits
Nothing was machined. The inside of the case, the tolerances, the prices and the tool life are our own assumptions, or values from the literature. And it's a student project about a public product, not work for Apple.
