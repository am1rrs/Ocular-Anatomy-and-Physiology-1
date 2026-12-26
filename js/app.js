{
  const COURSES = window.COURSES;
  const KEY = 'oap1-progress-v1';
  const LETTERS = ['A', 'B', 'C'];
  // One natural eye colour per course: [fibre, disc behind the fibres].
  const EYES = [
    ['#58b7e8', '#123f5c'], // blue
    ['#d9a04e', '#5a3512'], // hazel
    ['#83bd78', '#24472d'], // green
    ['#c07a4a', '#40200f'], // brown
    ['#b3c6d6', '#3b4c5a'], // grey
  ];
  const MISSED = '#ff6b4a';

  const app = document.getElementById('app');
  const dialog = document.getElementById('reset-dialog');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

  /* ---------- Saved progress ----------
     Per course: answers of the current round (option index per question),
     best finished score, and the questions still to be corrected. */
  const blank = () => COURSES.map(() => ({ answers: [], best: null, mistakes: [] }));

  function load() {
    const state = blank();
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      state.forEach((course, c) => {
        const old = saved?.[c];
        const total = COURSES[c].questions.length;
        const isIndex = (max) => (n) => Number.isInteger(n) && n >= 0 && n < max;
        if (Array.isArray(old?.answers) && old.answers.length <= total && old.answers.every(isIndex(3))) course.answers = old.answers;
        if (isIndex(total + 1)(old?.best)) course.best = old.best;
        if (Array.isArray(old?.mistakes)) course.mistakes = [...new Set(old.mistakes.filter(isIndex(total)))];
      });
    } catch { /* storage blocked or damaged: play without saved progress */ }
    return state;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* play on without saving */ }
  }

  let state = load();

  const isRight = (c, q, pick) => COURSES[c].questions[q].answer === pick;
  const scoreOf = (c) => state[c].answers.filter((pick, q) => isRight(c, q, pick)).length;
  const isDone = (c) => state[c].answers.length === COURSES[c].questions.length;
  const allMistakes = () => state.flatMap(({ mistakes }, c) => mistakes.map((q) => ({ c, q })));

  function setMistake(c, q, missed) {
    const rest = state[c].mistakes.filter((n) => n !== q);
    state[c].mistakes = missed ? [...rest, q].sort((a, b) => a - b) : rest;
  }

  /* ---------- Drawing ---------- */
  // Each fibre is one question: faint = to do, full = right, short coral stub = missed.
  function iris(fibres, disc, label = '') {
    const lines = fibres.map(({ colour, status }, i) => {
      const angle = ((i + 0.5) / fibres.length) * 2 * Math.PI - Math.PI / 2;
      const noise = Math.sin(i * 12.9898) * 0.5 + 0.5; // same shape on every draw
      const at = (r, turn = 0) => `${(Math.cos(angle + turn) * r).toFixed(1)} ${(Math.sin(angle + turn) * r).toFixed(1)}`;
      const start = status === 'missed' ? 74 : 38 + noise * 5;
      const end = 86 + noise * 6;
      const d = `M${at(start)}Q${at((start + end) / 2, (noise - 0.5) * 0.07)} ${at(end)}`;
      const stroke = status === 'missed' ? MISSED : colour;
      return `<path class="fibre" d="${d}" stroke="${stroke}" opacity="${status ? 1 : 0.32}"/>`;
    }).join('');
    return `<circle r="98" fill="${disc}"/>${lines}
      <circle r="96" fill="none" stroke="#06141c" stroke-width="5" opacity=".75"/>
      <circle class="pupil"/><ellipse cx="30" cy="-46" rx="13" ry="9" transform="rotate(35 30 -46)" fill="#fff" opacity=".9"/>${label}`;
  }

  const courseFibres = (c) => COURSES[c].questions.map((_, q) => {
    const pick = state[c].answers[q];
    return { colour: EYES[c][0], status: pick === undefined ? '' : isRight(c, q, pick) ? 'right' : 'missed' };
  });

  const pupilText = (big, small) =>
    `<text class="pupil-text" y="${small ? 7 : 11}">${big}</text><text class="pupil-sub" y="20">${small}</text>`;

  const roundIris = (fibres, disc, label, mood = '') =>
    `<svg class="${mood}" viewBox="-104 -104 208 208" aria-hidden="true"><circle r="104" fill="#fff" opacity=".95"/>${iris(fibres, disc, label)}</svg>`;

  let drawn = 0;
  function openEye(fibres, disc, many = false) {
    const id = `lids-${++drawn}`;
    const lids = 'M-196 22C-130 -62 -60 -98 8 -98C84 -98 150 -54 196 10C140 70 76 98 4 98C-72 98 -140 72 -196 22Z';
    const lashes = [-128, -92, -54, -14, 28, 70, 110, 146].map((x) => {
      const y = -98 + (x - 8) ** 2 / 330;
      return `<path d="M${x} ${y}q${x / 14 - 2} -16 ${x / 5} -${30 - Math.abs(x) / 14}"/>`;
    }).join('');
    return `<svg class="${many ? 'many' : ''}" viewBox="-205 -142 410 252" aria-hidden="true">
      <defs><clipPath id="${id}"><path d="${lids}"/></clipPath></defs>
      ${many ? `<g fill="none" stroke="#06202d" stroke-width="5" stroke-linecap="round">${lashes}</g>` : ''}
      <g clip-path="url(#${id})">
        <path d="${lids}" fill="#f7fbfc"/>
        <path d="M-196 22C-186 6 -172 -2 -158 6C-150 18 -156 34 -168 42Z" fill="#f3a493"/>
        <g transform="translate(4 -4)">${iris(fibres, disc)}</g>
        <path d="M-200 34C-130 -34 -60 -66 8 -66C84 -66 150 -28 200 24V-120H-200Z" fill="#0a2c3f" opacity=".2"/>
      </g>
      <path d="${lids}" fill="none" stroke="#06202d" stroke-width="7" stroke-linejoin="round"/></svg>`;
  }

  /* ---------- Screens ---------- */
  function home() {
    const answered = state.reduce((sum, course) => sum + course.answers.length, 0);
    const mistakes = allMistakes().length;
    const started = state.findIndex((course, c) => course.answers.length && !isDone(c));
    const next = started >= 0 ? started : state.findIndex((_, c) => !isDone(c));

    const rows = COURSES.map(({ title, questions }, c) => {
      const { answers, best, mistakes: missed } = state[c];
      const main = isDone(c)
        ? `<a class="btn" href="#result-${c + 1}">See result</a><button class="quiet" data-replay="${c}">Play again</button>`
        : `<a class="btn" href="#course-${c + 1}">${answers.length ? 'Continue' : 'Start'}</a>`;
      return `<li>
        <div>${openEye(courseFibres(c), EYES[c][1])}</div>
        <div><p class="num">Course ${c + 1}</p><h2>${esc(title)}</h2>
          <div class="bar"><i style="width:${(answers.length / questions.length) * 100}%"></i></div>
          <p class="stat">${answers.length}/${questions.length} answered${best === null ? '' : `, best score ${best}/${questions.length}`}</p></div>
        <div class="actions">${main}${missed.length ? `<a class="btn quiet" href="#review-${c + 1}">Review ${plural(missed.length, 'mistake')}</a>` : ''}</div>
      </li>`;
    }).join('');

    const wholeEye = COURSES.flatMap((_, c) => courseFibres(c));
    app.innerHTML = `
      <header class="hero field"><div>
        <div><h1 tabindex="-1">Ocular Anatomy and Physiology 1</h1>
          <p>${answered
            ? `${answered} of ${wholeEye.length} questions answered. Every answer fills one fibre of the iris.`
            : `${wholeEye.length} questions in five courses. Every answer fills one fibre of the iris.`}</p>
          <div class="actions">
            ${next >= 0 ? `<a class="btn" href="#course-${next + 1}">${started >= 0 ? 'Continue' : 'Start'} course ${next + 1}</a>` : ''}
            ${mistakes ? `<a class="btn quiet" href="#review-all">Review all ${plural(mistakes, 'mistake')}</a>` : ''}
          </div></div>
        <div class="look">${openEye(wholeEye, '#173848', true)}</div>
      </div></header>
      <ul class="courses">${rows}</ul>
      <footer><p>Progress is saved in this browser only.</p>
        ${answered || mistakes || state.some((s) => s.best !== null) ? '<button class="quiet" id="reset">Reset progress</button>' : ''}</footer>`;
  }

  // The question on screen: { c, q, pick, onPick, next, picture, tally, where, nextLabel }
  let current = null;

  function question(view) {
    current = view;
    const { c, q, pick } = view;
    const { text, options, answer } = COURSES[c].questions[q];
    const answered = pick !== undefined;
    const right = pick === answer;

    const buttons = options.map((option, i) => {
      const kind = !answered ? '' : i === answer ? 'good' : i === pick ? 'bad' : '';
      const note = { good: '✓ Correct', bad: '✗ Your answer' }[kind] ?? '';
      return `<button data-pick="${i}" class="${kind}" ${answered ? 'disabled' : ''}><b>${LETTERS[i]}</b><span>${esc(option)}</span>${note && `<em>${note}</em>`}</button>`;
    }).join('');

    app.innerHTML = `<div class="split">
      <aside class="field"><a class="back" href="#home">← All courses</a>
        <div class="eye">${view.picture(answered ? (right ? 'wide' : 'narrow') : '')}</div>
        <div class="tally">${view.tally()}</div></aside>
      <section class="sheet"><p class="where">${esc(view.where)}</p>
        <h1 tabindex="-1">${esc(text)}</h1>
        <div class="options">${buttons}</div>
        <div class="after">${answered
          ? `<p role="status">${right ? 'Correct.' : `Not quite. The answer is ${LETTERS[answer]}.`}</p><button id="next">${view.nextLabel()}</button>`
          : '<p class="keys">Press A, B or C, then Enter for the next question.</p>'}</div>
      </section></div>`;

    if (answered) document.getElementById('next').focus();
    else {
      scrollTo(0, 0);
      app.querySelector('h1').focus({ preventScroll: true });
    }
  }

  function pickOption(i) {
    if (!current || current.pick !== undefined) return;
    current.pick = i;
    current.onPick(i);
    save();
    question(current);
  }

  function play(c) {
    if (isDone(c)) return go(`result-${c + 1}`);
    const q = state[c].answers.length;
    const total = COURSES[c].questions.length;
    question({
      c, q,
      where: `Question ${q + 1} of ${total}. ${COURSES[c].title}`,
      picture: (mood) => roundIris(courseFibres(c), EYES[c][1], pupilText(q + 1, `of ${total}`), mood),
      tally: () => `<span>${scoreOf(c)} correct</span><span>${state[c].answers.length - scoreOf(c)} missed</span>`,
      onPick(pick) {
        state[c].answers.push(pick);
        setMistake(c, q, !isRight(c, q, pick));
        if (isDone(c)) state[c].best = Math.max(state[c].best ?? 0, scoreOf(c));
      },
      nextLabel: () => (q + 1 === total ? 'See result' : 'Next question'),
      next: () => play(c),
    });
  }

  function result(c) {
    if (!isDone(c)) return go('home');
    const { questions, title } = COURSES[c];
    const score = scoreOf(c);
    const missed = questions.map((item, q) => ({ ...item, q, pick: state[c].answers[q] })).filter((m) => m.pick !== m.answer);
    const list = missed.map((m) => `<li><h3>${m.q + 1}. ${esc(m.text)}</h3>
      <p class="bad">✗ You chose ${LETTERS[m.pick]}) ${esc(m.options[m.pick])}</p>
      <p class="good">✓ ${LETTERS[m.answer]}) ${esc(m.options[m.answer])}</p></li>`).join('');
    const left = state[c].mistakes.length;

    app.innerHTML = `<div class="split done">
      <aside class="field"><a class="back" href="#home">← All courses</a>
        <div class="eye">${roundIris(courseFibres(c), EYES[c][1], pupilText(score, `of ${questions.length}`), 'wide')}</div>
        <div class="tally"><span>Best score ${state[c].best}/${questions.length}</span></div></aside>
      <section class="sheet"><p class="where">Course ${c + 1}: ${esc(title)}</p>
        <h1 tabindex="-1">${missed.length ? `You got ${score} out of ${questions.length}` : `Perfect: ${score} out of ${questions.length}`}</h1>
        <p class="lead">${!missed.length ? 'Every fibre of this iris is filled.'
          : left ? `${plural(left, 'question')} still to correct.` : 'You have since corrected every mistake.'}</p>
        <div class="actions">${left ? `<a class="btn" href="#review-${c + 1}">Review ${plural(left, 'mistake')}</a>` : ''}
          <button class="quiet" data-replay="${c}">Play again</button></div>
        ${missed.length ? `<h2>Questions you missed</h2><ol class="missed">${list}</ol>` : ''}
      </section></div>`;
    showTop();
  }

  // Goes once through the saved mistakes. A right answer removes one, a wrong answer keeps it.
  function review(only) {
    const queue = allMistakes().filter(({ c }) => only === null || c === only);
    if (!queue.length) return go('home');
    const marks = [];
    const picture = (label, mood) => roundIris(
      queue.map(({ c }, i) => ({ colour: EYES[c][0], status: marks[i] ?? '' })),
      only === null ? '#173848' : EYES[only][1], label, mood);
    const fixed = () => marks.filter((m) => m === 'right').length;

    const step = (i) => {
      if (i === queue.length) return finish();
      const { c, q } = queue[i];
      question({
        c, q,
        where: `Mistake ${i + 1} of ${queue.length}. Course ${c + 1}, question ${q + 1}`,
        picture: (mood) => picture(pupilText(i + 1, `of ${queue.length}`), mood),
        tally: () => `<span>${fixed()} corrected</span><span>${marks.length - fixed()} still to learn</span>`,
        onPick(pick) {
          const right = isRight(c, q, pick);
          marks.push(right ? 'right' : 'missed');
          setMistake(c, q, !right);
        },
        nextLabel: () => (i + 1 === queue.length ? 'Finish review' : 'Next question'),
        next: () => step(i + 1),
      });
    };

    const finish = () => {
      current = null;
      const left = queue.length - fixed();
      app.innerHTML = `<div class="split done">
        <aside class="field"><a class="back" href="#home">← All courses</a>
          <div class="eye">${picture(pupilText(fixed(), `of ${queue.length}`), 'wide')}</div><div class="tally"></div></aside>
        <section class="sheet"><p class="where">${only === null ? 'All courses' : `Course ${only + 1}: ${esc(COURSES[only].title)}`}</p>
          <h1 tabindex="-1">${left ? `You corrected ${fixed()} of ${plural(queue.length, 'mistake')}` : 'No mistakes left to review'}</h1>
          <p class="lead">${left ? `${plural(left, 'question')} will stay in your list until you get ${left === 1 ? 'it' : 'them'} right.` : 'You answered every one of them correctly this time.'}</p>
          <div class="actions">${left ? '<button id="again">Review again</button>' : ''}<a class="btn ${left ? 'quiet' : ''}" href="#home">All courses</a></div>
        </section></div>`;
      showTop();
    };
    step(0);
  }

  function showTop() {
    scrollTo(0, 0);
    app.querySelector('h1').focus({ preventScroll: true });
  }

  /* ---------- Navigation: #home, #course-1, #result-1, #review-1, #review-all ---------- */
  function render() {
    current = null;
    const [, view, n] = location.hash.match(/^#(course|result|review)-([1-9]|all)$/) ?? [];
    const c = Number(n) - 1;
    if (view === 'review' && n === 'all') review(null);
    else if (view && COURSES[c]) ({ course: play, result, review })[view](c);
    else { home(); showTop(); }
  }
  function go(name) {
    if (location.hash === `#${name}`) render();
    else location.hash = name; // hashchange renders
  }

  addEventListener('hashchange', render);
  addEventListener('storage', (e) => { // changed in another tab
    if (e.key === KEY || e.key === null) { state = load(); render(); }
  });

  app.addEventListener('click', (e) => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.dataset.pick) pickOption(Number(button.dataset.pick));
    else if (button.id === 'next') current.next();
    else if (button.id === 'again') render();
    else if (button.id === 'reset') dialog.showModal();
    else if (button.dataset.replay) {
      const c = Number(button.dataset.replay);
      state[c].answers = []; // best score and mistakes stay
      save();
      go(`course-${c + 1}`);
    }
  });

  document.getElementById('reset-cancel').addEventListener('click', () => dialog.close());
  document.getElementById('reset-confirm').addEventListener('click', () => {
    state = blank();
    save();
    dialog.close();
    render();
  });

  addEventListener('keydown', (e) => {
    if (!current || dialog.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (current.pick !== undefined) {
      if (e.key === 'Enter' && !e.target.closest('a, button')) current.next();
      return;
    }
    // Letters by what is typed (AZERTY), or by position on non-Latin layouts such as Arabic.
    const typed = /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : e.code.replace(/^Key/, '');
    const digit = e.code.match(/^(?:Digit|Numpad)([123])$/);
    const i = digit ? digit[1] - 1 : LETTERS.indexOf(typed);
    if (i >= 0) { e.preventDefault(); pickOption(i); }
  });

  render();
}
