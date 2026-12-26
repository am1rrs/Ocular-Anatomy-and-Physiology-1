# Ocular Anatomy and Physiology 1

A quiz game with 500 multiple-choice questions: five courses of 100 questions each.

- Play a course from question 1 to 100. You can stop at any time and continue later.
- See the correct answer after each choice, and your score at the end.
- Review only the questions you missed, for one course or for all of them. A question leaves the list once you answer it correctly.
- Keyboard: `A` `B` `C` (or `1` `2` `3`) to answer, `Enter` for the next question.

Progress is saved in the browser. There are no accounts, and progress does not move between devices.

## Run it

Open `index.html` in a browser. There is nothing to install.

## Put it online with GitHub Pages

1. On GitHub, open **Settings**, then **Pages**.
2. Under **Source**, choose **Deploy from a branch**.
3. Choose the branch that holds these files and the `/ (root)` folder, then **Save**.

GitHub shows the address of the site on the same page after a minute or two. On a free GitHub plan, the repository must be public.

## Change the questions

1. Edit `data/questions.md` and `data/answers.md`. Keep the same format.
2. Run `node scripts/build-questions.mjs`. It stops and lists the problems if a question or an answer is missing, or if an answer does not match its option.

Do not edit `js/questions.js` by hand: the script writes it.
