title: A bearing-fault paper I couldn't replicate
summary: The paper reports 99.6% accuracy from motor current. I rebuilt the method and got 46.9%.
people: **Matteo Paolini**
context: Electrical machines and drives, UNIVPM, 2026. Machine learning on public data
links: Code | https://github.com/matpaol/MacchineEdAzionamentiExam || Original paper | https://doi.org/10.3390/s21248453

@chart replication.svg | Bar chart of the test accuracy: 99.6% in the paper, 46.9% in my replication, 36.9% with the raw signal. Always guessing the most common class gives 35.4% | Test accuracy on the same 17 bearings.

## The problem
Worn bearings are one of the main reasons electric motors fail. If you could spot them from the motor current, you wouldn't need extra vibration sensors.

A 2021 paper (Toma, Piltan and Kim) does it in two steps. A network learns to redraw the current of healthy motors. When it sees a damaged one it should redraw it badly, and a second network reads the type of fault from that error. I wanted to see if the result held.

## What I did
I rebuilt the method on the same 17 bearings from the public Paderborn dataset. The paper leaves out some details, such as the kernel size. I worked them out from the number of parameters it gives for each layer, and wrote down every choice I had to make myself.

## Result
I got 46.9%. The error was almost the same for healthy and damaged bearings, so there was little left for the second network to read.

## What went wrong
The last layer of the network uses a function, SELU, that can't go below −1.758. The motor current goes down to about −3 A. A quarter of the samples, 25.4%, were simply out of reach, and most of the error came from there. The network was measuring its own clipping.

I then changed one thing at a time. Tuning the training did nothing. Removing the clipping took the AUC, a score where 0.5 is a coin toss, from 0.60 to 0.77.

@chart ablation.svg | Bar chart of the AUC after each change: between 0.595 and 0.617 when tuning the training, 0.718 with a linear output layer, 0.775 with the input scaled to fit | AUC after each change. Training tweaks leave the score where it was. Removing the clipping moves it.

That is better, but still far from the paper, so something else must differ too. I can't say that the paper is wrong, only that its description wasn't enough for me to get the same result.

There is also a problem with the test. The paper splits the data at random, so pieces of the same four-second recording end up in both training and test. I kept that split to make the comparison fair. The notebooks also include a stricter protocol, where whole bearings are left out of the training.
