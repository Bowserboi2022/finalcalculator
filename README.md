# Final Score & GPA Calculator

A browser-based calculator for estimating the score needed on a final exam and calculating unweighted and weighted GPA totals.

**[Open the calculator](https://bowserboi2022.github.io/finalcalculator/)**

## Features

- Calculate the required final exam score for a target letter grade
- Estimate a real final semester grade
- Calculate unweighted and weighted semester GPA
- Combine the current semester with prior semesters to estimate a new GPA
- Support Normal, Honors, AP, and custom-weighted Other classes
- Customize letter-grade cutoffs and grade points
- Drag classes to reorder them
- Save data locally in the browser
- Import and export class, GPA, and settings data as JSON
- Work entirely in the browser with no account or server required

## How to use

1. Open the calculator.
2. Add each class and enter:
   - The class name
   - The grade before the final
   - The wanted letter grade
   - The final exam weight
   - The real final semester grade, if it is already known
   - The class type
3. Enter the current GPA and the number of completed semesters, if applicable.
4. Adjust the grading scale or class weights in Settings as needed.

The **Required score** column shows the final percentage needed to earn the selected target grade.

## Calculations

For a class with a current grade `G`, final weight `W`, and target cutoff `T`, the required final score is:

```text
Required score = (T - G x (1 - W)) / W
```

Here, `W` is expressed as a decimal.

The semester GPA is calculated from the Real Final Semester Grade when it is provided. Otherwise, it uses the current class grade. Blank class fields are not included in GPA totals.

The new GPA uses this formula when prior GPA information is provided:

```text
New GPA = (Prior GPA x Completed semesters + This semester GPA) / (Completed semesters + 1)
```

### Weighted GPA

Class-type weights add a bonus to a class's grade-point value:

- Normal: `1.00`
- Honors: `1.75` by default
- AP: `2.00` by default
- Other: `1.50` by default

For example, an Honors class earning an A receives an additional `0.75` grade points under the default settings. Classes earning an F receive no class-type bonus.

## Saving and privacy

Classes, GPA values, and settings are saved locally in the browser with `localStorage`. They are not collected or sent to a server.

Use **Export** to download a JSON backup and **Import** to restore a backup. Use **Delete saved data** to remove calculator data stored by this browser.

## Local development

This project is a static website and requires no build step or dependencies.

```bash
git clone https://github.com/Bowserboi2022/finalcalculator.git
cd finalcalculator
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

The app can also be hosted directly from any static web server or from GitHub Pages.

## Project files

- `index.html` - Page structure and controls
- `style.css` - Layout and responsive styling
- `script.js` - Calculations, GPA logic, imports, exports, and local storage
- `favicon.svg` - Site icon

## Credits

Original site by Noah Bandstra.

For suggestions or feedback, contact [support@my-grades.net](mailto:support@my-grades.net).
