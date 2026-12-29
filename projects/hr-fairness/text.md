title: Are AI recommendations equally achievable?
summary: When a model tells people what to change, does the advice cost some groups more? I led the fairness analysis.
people: **Matteo Paolini**, in a team of three
context: INFO-H512, ULB, 2026. Machine learning on public data
links: Code | https://github.com/francescagrasso02/infoh512-project || My notebook | https://github.com/francescagrasso02/infoh512-project/blob/main/notebooks/5.%20FACTS.ipynb

@chart recourse-cost.svg | Dot plot of the median cost of the advice for each group, with two models. The widest gap is by age with XGBoost: 1.02 under 35, 0.77 from 35 up | How much has to change, for each group and for the two models: the median, with all the changes added up. The scale starts at 0.7.

## The problem
Some models predict which employees are likely to leave. Others go further and say what would have to change for the prediction to flip: a higher salary, for example. People usually check that the predictions are equally accurate for everyone. We asked if the advice is equally easy to follow.

## What I did
There were three of us. I led the fairness analysis, tested what happens when the salary limit changes, and made the figures.

## How it works
We trained two models, a Random Forest and XGBoost, on a public IBM dataset, and used DiCE to generate the advice. We kept the advice realistic: nobody can change their age, every value stays within a sensible range, and the salary can only grow up to a limit.

Then we compared groups by gender, age and marital status. How much has to change? How often is the change small enough to be affordable? How many options does each person get?

## Result
Women and men get much the same treatment. Age is where it goes wrong. With XGBoost, everybody aged 35 or over finds some advice that works, against 88% of the younger employees. Cheap advice reaches 63% of the first group and 36% of the second.

The Random Forest spreads the cost more evenly. Its largest gap is between divorced and single people: 65% and 47% find cheap advice.

A smaller budget makes things slightly worse. When we lowered the maximum raise from 50% to 20%, XGBoost's gap in how many people find any advice went from 12 to 15 points by age. The Random Forest hardly moved.

## Limits
This is a benchmark dataset, not a real company. And flipping a prediction is not the same as changing what a person does: nothing here shows that a raise would make somebody stay.
