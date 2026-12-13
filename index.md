# Final Score & GPA Calculator

A free calculator at https://my-grades.net/ that shows the score a student needs on a final exam to reach a target grade, and what their GPA will be. It runs in the browser and needs no account.

## What it does

- Calculates the required final exam score for each class
- Calculates unweighted and weighted semester GPA, with Normal, Honors, AP, and custom-weighted classes
- Combines the current semester with past semesters to estimate a new GPA
- Lets students change the letter-grade cutoffs, grade points, and class weights to match their school
- Saves everything in the browser, with export and import for backups

## Required score

Required score = (Wanted cutoff - Grade x (1 - Final weight)) / Final weight

The final weight is a decimal (20% = 0.2).

Example: with an 85% going in, a final worth 20%, and a B cutoff of 79.5%, the required score is (79.5 - 85 x 0.8) / 0.2 = 57.5%.

Students can also aim for a plus, flat or minus grade. By default a flat A starts at 93% and an A+ at 97% (B: 83/87, C: 73/77, D: 63/67). A minus starts at the letter's minimum. This doesn't change GPA.

- Over 100%: the grade can't be reached on the final alone.
- 0% or below: the grade is already locked in.

## GPA

Each class becomes grade points using the grading scale. By default: A (89.5%+) = 4, B (79.5%+) = 3, C (69.5%+) = 2, D (59.5%+) = 1, F = 0.

Weighted GPA adds the class weight minus 1 to each class's grade points. Default weights: Normal 1, Honors 1.75, AP 2, Other 1.5. An F gets no bonus.

New GPA = (Current GPA x Completed semesters + This semester's GPA) / (Completed semesters + 1)

## Guides

- What do I need on my final?: https://my-grades.net/what-do-i-need-on-my-final
- Weighted vs. unweighted GPA: https://my-grades.net/weighted-vs-unweighted-gpa

## Privacy

Grades stay in the student's browser and are never sent to a server. The site shows Google ads, which may use cookies. Privacy policy: https://my-grades.net/privacy

## Contact

support@my-grades.net
