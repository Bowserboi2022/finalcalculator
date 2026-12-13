# Changelog

Notable changes to the Final Score & GPA Calculator, newest first.

## 2026-12-13 (evening)

### Added
- A **Use +/− grades** checkbox under the class table, off by default. It shows or hides the +/− column and its settings.
- A **+/−** column next to Wanted grade, for aiming at a plus, flat or minus grade. It starts on **Any**, which works the same as before.
- **Flat %** and **+ %** columns in the grading scale settings. A flat A starts at 93 and an A+ at 97 by default.

## 2026-12-13 (later that day)

### Added
- The arrow keys move between boxes in the class table, like a spreadsheet. They no longer change the number or dropdown you're on.
- When your table already has classes, a dropdown under each pasted class shows which one it will update, and lets you change it.

### Fixed
- Pasting no longer adds a second copy of a class whose name is slightly different, such as "AP Bio" and "AP Biology".

## 2026-12-13

### Added
- **Paste grades** fills in class names, current grades and class types from a copied PowerSchool Grades and Attendance page.
- **Clear grades** empties every class's grades but keeps names, wanted grades, weights and types.
- **Clear all** removes every class but keeps your GPA info and settings.
- Paste grades from Schoology (experimental) as well as PowerSchool. A switch in the paste window picks the site, and if nothing is found the other site is tried automatically.
- Final weights are filled in from Schoology when a single final is left to grade and the category weights add up to 100%.
- A **Next** button in the paste window, shown when a checked class has no grade yet or an unclear final weight. It opens a **Fill in what's missing** step: a table of those classes with a box for each missing grade or final weight, plus **Back** and **Add to my classes** buttons.
- A link to the Instagram account, @thebestgradecalculator, at the bottom of the page.
- Two guides, **What do I need on my final?** and **Weighted vs. unweighted GPA**, linked at the bottom of the page.
- `/calculator` forwards to the home page.

### Changed
- Pasting into a class already in the table also fills in its final weight if that was blank.
- **Add to my classes** sits on the right of the paste window. When **Next** is shown, it sits just to its left without its blue highlight.
- The pasted classes are shown in a table with the same header as **Fill in what's missing** (Class, Grade, Final weight), with the note above it. Clicking anywhere on a row checks or unchecks it.
- After pasting, the paste window scrolls to the bottom so the buttons are in view.
- **Add to my classes**, **Clear grades** and **Clear all** are grayed out when there's nothing for them to do.
- Messages such as "Grades cleared." now appear to the left of the **Help** button instead of between **Help** and **Import**.
- Help shows an example of a filled-in class table.
- README, Help and the privacy policy cover Schoology.

## 2026-12-11

### Added
- GPA is calculated by semester and combined with your prior semesters.
- A **Help** button that opens a guide written for students, with How to use open by default.
- A 404 page that shows the missing address as the "wanted grade", served for missing pages on Cloudflare Workers.
- Privacy policy page, `ads.txt`, Google Ads and an ad disclosure in the footer.
- A favicon.
- A full project README.

### Changed
- README links point to my-grades.net.
- The footer privacy note is centered.

## 2026-12-10

### Added
- First version of the calculator: the score needed on each final, unweighted and weighted GPA, Normal/Honors/AP/Other class types, a real final semester grade, drag-to-reorder classes, customizable settings, Import/Export backups, Delete saved data, and automatic saving in the browser.
- Contact email and a note inviting suggestions.
- Royal blue and gold school colors.
- The GPA card collapses like Settings.
- A small link to the project repository.
