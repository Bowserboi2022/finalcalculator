# Final Score & GPA Calculator

A browser-based calculator for estimating the score needed on a final exam and calculating unweighted and weighted GPA totals.

**[Open the calculator](https://my-grades.net/)**

## Features

- Calculate the required final exam score for a target letter grade
- Use a real final semester grade, once known, in GPA totals
- Calculate unweighted and weighted semester GPA
- Combine the current semester with prior semesters to estimate a new GPA
- Support Normal, Honors, AP, and custom-weighted Other classes
- Aim for a plus, flat, or minus grade
- Customize letter-grade, plus, and minus cutoffs and grade points
- Paste a copied PowerSchool or Schoology page to fill in class names, current grades, class types, and (from Schoology, experimental) final weights
- Drag classes to reorder them
- Move between boxes with the arrow keys
- Clear just the grades or every class at once
- Save data locally in the browser
- Import and export class, GPA, and settings data as JSON
- Built-in Help with a worked example
- Work entirely in the browser with no account or server required

## How to use

1. Add a row for each class and fill in:
   - **Grade (%)**: your grade right now, before the final
   - **Wanted grade**: the letter grade you're aiming for
   - **Final weight (%)**: how much the final counts toward your semester grade (check your syllabus)
   - **Class type**: Normal, Honors, AP, or Other, for weighted GPA
2. Read **Required score**: the score you need on the final to end up with your wanted grade.
3. After the final, enter your **Real final semester grade** so your GPA uses your actual grade.
4. For your overall GPA, enter your current GPA and how many semesters it covers in the GPA box.
5. Adjust the grading scale or class weights in Settings if your school uses different ones.

If your school gives plus and minus grades, check **Use +/− grades** under the class table, then pick +, Flat, or - next to the wanted grade. **Any** just means the letter.

Use the arrow keys to move between boxes, like a spreadsheet. On a dropdown, press Space to open it, or type the first letter of your choice.

Your work saves automatically. Blank fields are left out of the math.

### Paste from PowerSchool or Schoology

1. On a computer, open the page with your grades:
   - **PowerSchool:** open **Grades and Attendance**.
   - **Schoology (experimental):** open **Grades > Grade Report**, click **Download Student Report**, then select the grading period and the classes you want to include.
2. Select the whole page and copy it.
3. Click **Paste grades** under the class table, choose PowerSchool or Schoology, and paste into the box.
4. Uncheck any classes you don't want, then click **Add to my classes**. If **Next** appears, click it to fill in missing grades or final weights first.

Classes already in the table are matched by name ("AP Bio" matches "AP Biology") and only have their grade updated, plus the final weight if it was blank. If one is matched wrong, or your class has no name, pick where it goes in the dropdown under its name. Wanted grades still need to be picked by hand.

- **PowerSchool** pages don't include final weights. If several terms have grades, the last one listed is used.
- **Schoology** final weights are filled in only when a single final is left to grade and the category weights add up to 100%. Schoology may round grades to a whole number, which can shift the required score by a few points.

This was built around one school's layout for each site, so other schools' pages may not be read correctly. This project is not affiliated with or endorsed by PowerSchool or Schoology.

### Starting a new term

- **Clear grades** empties the Grade and Real final semester grade columns. Class names, wanted grades, weights, and types stay.
- **Clear all** removes every class. Your current GPA and settings stay.

Both ask first, because they can't be undone. **Export** a backup beforehand if you might want the old grades.

### Understanding your required score

- **Between 0% and 100%:** that's the score you need on the final.
- **Over 100%:** that grade can't be reached on the final alone.
- **0% or below:** you've already locked in that grade, even with a 0 on the final.

**Example:** You have an 85%, the final is worth 20%, and you want a B (79.5% or higher by default). The 80% of your grade that's already done gives you 85 × 0.8 = 68 points. You need 11.5 more points from the final, which is worth 20, so you need 11.5 ÷ 0.2 = **57.5%**.

## Calculations

The required final score is:

```text
Required score = (Wanted cutoff - Grade x (1 - Final weight)) / Final weight
```

The final weight is written as a decimal (20% = 0.2).

With **Use +/− grades** on, the wanted cutoff depends on the **+/−** choice. These are the defaults, which can be changed in Settings:

| Letter | Any or - | Flat | + |
| --- | --- | --- | --- |
| A | 89.5% | 93% | 97% |
| B | 79.5% | 83% | 87% |
| C | 69.5% | 73% | 77% |
| D | 59.5% | 63% | 67% |

Plus and minus only affect the required score. GPA uses the letter.

Each class turns into grade points using the grading scale in Settings (A = 4, B = 3, and so on by default). It uses the real final semester grade when one is entered, and the current grade otherwise. Semester GPA is the average across classes.

When a current GPA and completed semester count are entered, the new GPA is:

```text
New GPA = (Current GPA x Completed semesters + This semester's GPA) / (Completed semesters + 1)
```

### Weighted GPA

Each class type has a weight, and the bonus added to a class's grade points is the weight minus 1. By default:

- Normal: `1` (no bonus)
- Honors: `1.75`
- AP: `2`
- Other: `1.5`

So with the defaults an A in an Honors class counts as 4.75. A class earning an F gets no bonus. Weights can be changed in Settings.

## Saving and privacy

Classes, GPA values, and settings are saved in the browser with `localStorage`. They are never sent to a server, so they don't follow you to another browser or device.

Text pasted from PowerSchool or Schoology is read in the browser and cleared from the box right away. Only the names, grades, types, and final weights of the classes you choose to add are saved.

Use **Export** to download a JSON backup and **Import** to restore it, on the same device or another one. Use **Delete saved data** to remove everything the calculator stored in this browser.

The site shows ads from Google AdSense, which may use cookies. See the [privacy policy](https://my-grades.net/privacy.html) for details.

## Local development

This project is a static website and requires no build step or dependencies.

```bash
git clone https://github.com/Bowserboi2022/finalcalculator.git
cd finalcalculator
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

The live site runs on Cloudflare Workers and redeploys on every push to `main`. The app can also be hosted from any static web server or from GitHub Pages.

Python's local server doesn't use `404.html` for missing pages. To test that, run `npx wrangler dev` instead and open any made-up address.

## Project files

- `index.html` - Page structure, controls, and the Help dialog
- `style.css` - Layout and responsive styling
- `script.js` - Calculations, GPA logic, imports, exports, and local storage
- `what-do-i-need-on-my-final.html`, `weighted-vs-unweighted-gpa.html` - Guides (keep in step with the calculator's defaults)
- `privacy.html` - Privacy policy
- `404.html` - Page shown for missing addresses, with the address filled in as the "wanted grade"
- `robots.txt` - Crawler rules and AI usage preferences
- `sitemap.xml` - Public pages for search engines (add new pages here)
- `index.md` - Markdown version of the home page for AI agents (keep in step with the calculator)
- `worker.js` - Serves `index.md` when a client asks for Markdown
- `ads.txt` - AdSense authorized seller declaration
- `favicon.png` - Site icon
- `CHANGELOG.md` - What changed, newest first
- `example.png` - Filled-in class table shown in Help
- `wrangler.jsonc` - Cloudflare Workers config, including the setting that serves `404.html`
- `_redirects` - Addresses that forward somewhere else, such as `/calculator` to the home page
- `.assetsignore` - Files Cloudflare leaves out of the published site

## Credits

Original site by Noah Bandstra.

For suggestions or feedback, contact [support@my-grades.net](mailto:support@my-grades.net) or find us on Instagram at [@thebestgradecalculator](https://www.instagram.com/thebestgradecalculator/).
