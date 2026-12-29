title: Fault diagnosis on a water–air plant
summary: A detector can look good by learning the operating point instead of the fault. I tested for that before trusting it.
people: **Matteo Paolini**
context: Smart factories, UNIVPM, 2026. Machine learning on public data

@chart shortcut.svg | Bar chart: 52.6% false alarms in the reference regime, 1.1% in the other 44 | Healthy samples flagged as faulty by a detector trained on every regime.

## The problem
A test plant pushes water and air through an ejector and records its sensors and controllers ten times a second. The public dataset has 46 healthy recordings, over 45 operating regimes, and 21 faulty ones. I worked on three faults: water inlet blocked, air outlet blocked, and an air leak.

All the faults were recorded in the same regime. A model can learn "this is that regime" instead of "this is a fault" and still score very well.

## What I did
The whole study: checking the data, splitting it, training the models and going through their mistakes.

## How it works
**First, the trap.** I trained a detector on every regime and looked only at the healthy samples. In the regime where the faults were recorded, it raised a false alarm 52.6% of the time. In the other 44, 1.1%. It had learned the regime.

**Then, a fair split.** Samples a tenth of a second apart are almost identical, so a random split would put near copies in the training and in the test. I cut the recordings into ten-second blocks and threw away two seconds at each border.

**Then, the model.** A Random Forest that works within one regime, using 27 signals from the sensors and controllers.

## Result
Over three runs it finds between 502 and 515 of the 523 faulty samples, with no false alarms on 798 healthy ones. The detector trained on every regime misses at least 163 faults and raises at least 49 false alarms. Telling the faults apart works 97.3% of the time.

## What went wrong
I also tried a method that learns only what normal looks like and flags anything unusual (Local Outlier Factor). It failed, because the faulty samples sat closer together than the healthy ones. To the method, they looked like the normal ones.

## Limits
The faults come from one regime and one severity, and the training and test blocks come from the same recordings. The approach works on this dataset. I haven't shown that it would catch a new fault on another day.
