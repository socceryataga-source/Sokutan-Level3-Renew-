
const setupScreen = document.getElementById('setup-screen');
const quizScreen = document.getElementById('quiz-screen');
const resultScreen = document.getElementById('result-screen');

const startInput = document.getElementById('start-rank');
const endInput = document.getElementById('end-rank');
const startBtn = document.getElementById('start-btn');

const modeButtons = document.querySelectorAll('.seg-btn');
const modeIndicator = document.getElementById('mode-indicator');

const progressText = document.getElementById('progress-text');
const rangeText = document.getElementById('range-text');
const progressFill = document.getElementById('progress-fill');
const wordText = document.getElementById('word-text');
const choicesWrap = document.getElementById('choices');
const feedback = document.getElementById('feedback');
const speakBtn = document.getElementById('speak-btn');

const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');

const retryBtn = document.getElementById('retry-btn');
const backBtn = document.getElementById('back-btn');
const resultSummary = document.getElementById('result-summary');

let selectedMode = 'sequential';
let quizItems = [];
let answers = [];
let currentIndex = 0;
let currentRange = { start: 1553, end: 1903 };

function showScreen(target) {
  [setupScreen, quizScreen, resultScreen].forEach(screen => screen.classList.remove('active'));
  target.classList.add('active');
}

modeButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    modeButtons.forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    selectedMode = btn.dataset.mode;
  });
});

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getFilteredItems(start, end) {
  return QUIZ_DATA.filter(item => item.rank >= start && item.rank <= end)
    .sort((a, b) => a.rank - b.rank);
}

function initQuiz() {
  const start = Number(startInput.value);
  const end = Number(endInput.value);

  if (!Number.isInteger(start) || !Number.isInteger(end)) {
    alert('開始番号と終了番号を入力してください。');
    return;
  }
  if (start < 1553 || end > 1903 || start > end) {
    alert('1553〜1903の範囲で、開始番号≦終了番号になるように入力してください。');
    return;
  }

  currentRange = { start, end };

  const filtered = getFilteredItems(start, end);
  if (filtered.length === 0) {
    alert('指定範囲にデータがありません。');
    return;
  }

  quizItems = selectedMode === 'random' ? shuffle(filtered) : filtered;
  answers = new Array(quizItems.length).fill(null);
  currentIndex = 0;

  modeIndicator.textContent = selectedMode === 'random' ? 'ランダム' : '順番通り';
  rangeText.textContent = `${start} - ${end}`;

  showScreen(quizScreen);
  renderQuestion();
}

function renderQuestion() {
  stopSpeaking();

  const item = quizItems[currentIndex];
  wordText.textContent = item.word;

  progressText.textContent = `${currentIndex + 1} / ${quizItems.length}`;
  progressFill.style.width = `${((currentIndex + 1) / quizItems.length) * 100}%`;

  choicesWrap.innerHTML = '';
  feedback.className = 'feedback hidden';
  feedback.innerHTML = '';

  const letters = ['A', 'B', 'C', 'D'];

  item.choices.forEach((choice, idx) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice-btn';
    button.innerHTML = `
      <div class="choice-head">
        <div class="choice-letter">${letters[idx]}.</div>
        <div class="choice-text">${choice}</div>
      </div>
    `;

    const alreadyAnswered = answers[currentIndex] !== null;
    if (alreadyAnswered) {
      button.classList.add('disabled');
      applyChoiceState(button, idx, item, answers[currentIndex]);
    } else {
      button.addEventListener('click', () => handleAnswer(idx));
    }

    choicesWrap.appendChild(button);
  });

  if (answers[currentIndex] !== null) {
    renderFeedback(answers[currentIndex] === item.answer, item);
  }

  prevBtn.disabled = currentIndex === 0;
  nextBtn.textContent = currentIndex === quizItems.length - 1 ? '結果へ' : '次へ';
}

function applyChoiceState(button, choiceIndex, item, selectedIndex) {
  if (choiceIndex === item.answer) button.classList.add('correct');
  if (choiceIndex === selectedIndex && selectedIndex !== item.answer) button.classList.add('incorrect');
}

function handleAnswer(selectedIndex) {
  if (answers[currentIndex] !== null) return;

  const item = quizItems[currentIndex];
  answers[currentIndex] = selectedIndex;

  [...choicesWrap.children].forEach((button, idx) => {
    button.classList.add('disabled');
    applyChoiceState(button, idx, item, selectedIndex);
  });

  renderFeedback(selectedIndex === item.answer, item);
}

function renderFeedback(isCorrect, item) {
  feedback.className = `feedback ${isCorrect ? 'good' : 'bad'}`;
  feedback.innerHTML = `
    <div class="feedback-title">${isCorrect ? '正解です！' : '不正解です'}</div>
    <div class="feedback-body">
      <div><strong>正しい意味：</strong>${item.meaning}</div>
      <div class="example-box">
        <div class="example-label">EXAMPLE</div>
        <div>${item.example}</div>
        <div style="margin-top:8px;"><strong>和訳：</strong>${item.translation}</div>
      </div>
    </div>
  `;
}

function showResult() {
  stopSpeaking();
  const correctCount = answers.filter((ans, i) => ans === quizItems[i].answer).length;
  const total = quizItems.length;
  const percent = Math.round((correctCount / total) * 100);
  resultSummary.textContent =
    `${currentRange.start}〜${currentRange.end}を ${selectedMode === 'random' ? 'ランダム' : '順番通り'} で練習しました。正解数は ${correctCount} / ${total}、正答率は ${percent}% です。`;
  showScreen(resultScreen);
}

prevBtn.addEventListener('click', () => {
  if (currentIndex === 0) return;
  currentIndex -= 1;
  renderQuestion();
});

nextBtn.addEventListener('click', () => {
  if (currentIndex === quizItems.length - 1) {
    showResult();
    return;
  }
  currentIndex += 1;
  renderQuestion();
});

retryBtn.addEventListener('click', () => {
  startInput.value = currentRange.start;
  endInput.value = currentRange.end;
  initQuiz();
});

backBtn.addEventListener('click', () => {
  stopSpeaking();
  showScreen(setupScreen);
});

startBtn.addEventListener('click', initQuiz);

function stopSpeaking() {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  speakBtn.classList.remove('playing');
}

function speakCurrentWord() {
  const item = quizItems[currentIndex];
  if (!item || !('speechSynthesis' in window)) return;

  stopSpeaking();
  const utterance = new SpeechSynthesisUtterance(item.word);
  utterance.lang = 'en-US';
  utterance.rate = 0.92;
  utterance.pitch = 1.0;
  utterance.onstart = () => {
    speakBtn.classList.add('playing');
  };
  utterance.onend = () => {
    speakBtn.classList.remove('playing');
  };
  utterance.onerror = () => {
    speakBtn.classList.remove('playing');
  };
  window.speechSynthesis.speak(utterance);
}

speakBtn.addEventListener('click', speakCurrentWord);
window.addEventListener('beforeunload', stopSpeaking);
