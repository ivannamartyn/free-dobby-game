// ВСТАВТЕ СЮДИ ВАШ URL З GOOGLE APPS SCRIPT:
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycby12Wvi-nD_rv6b-72i_91iDH_PwWfGznekKSo5EuqZod0c4blYGkbVQDtHdNQAyNaI/exec';

let currentLang = 'uk';
let dialogStep = 0;
let startTime = 0;
let timerInterval = null;
let clickAttempts = 0;
let sockFound = false;

const player = {
  firstName: '',
  lastName: '',
  house: ''
};

const translations = {
  uk: {
    gameTitle: 'Визволь Доббі',
    regHeading: 'Реєстрація Чарівника',
    regSubtitle: 'Заповніть пергамент, перш ніж увійти до Таємної кімнати',
    labelFirstName: "Ім'я",
    labelLastName: 'Прізвище',
    labelHouse: 'Гуртожиток Гоґвортсу',
    selectHouse: 'Оберіть гуртожиток...',
    houseGryffindor: '🦁 Ґрифіндор',
    houseSlytherin: '🐍 Слизерин',
    houseRavenclaw: '🦅 Рейвенклов',
    houseHufflepuff: '🦡 Гафелпаф',
    btnStartDialog: 'Поговорити з Доббі ✨',
    hudHint: 'Знайдіть заховану шкарпетку серед мотлоху у Таємній кімнаті!',
    winTitle: '«Доббі вільний!»',
    btnPlayAgain: 'Зіграти ще раз 🔄',
    saving: '⏳ Записуємо подвиг у Книгу Гоґвортсу...',
    savedOk: '✅ Ваш результат успішно записано в Google Таблицю!',
    savedLocal: '⚠️ Результат збережено локально (вкажіть URL Apps Script у script.js).',
    winMsg: (name, house, sec, clicks) =>
      `Чарівник ${name} із гуртожитку ${house} подарував Доббі шкарпетку за ${sec} сек. (кліків: ${clicks})! Тепер Доббі вільний ельф!`, dialogs: [ { text: (name) => `О, добрий чарівнику ${name}! Доббі так радий вас бачити! Злі хазяї заховали єдину шкарпетку Доббі глибоко у Таємній кімнаті серед старого мотлоху...`,
        options: [
          { text: 'Не хвилюйся, Доббі! Я допоможу тобі її знайти.', next: 1 },
          { text: 'А чому саме шкарпетка зробить тебе вільним?', next: 1 }
        ]
      },
      {
        text: () => `Ельф-домовик може стати вільним, лише якщо йому подарують одяг! Доббі поклявся берегти чарівників, але так мріє про свободу. Ви готові увійти до Таємної кімнати?`,
        options: [
          { text: 'Так! Відчиняймо Таємну кімнату! 🗝️', start: true },
          { text: 'Звісно! Вперед на пошуки шкарпетки! 🧦', start: true }
        ]
      }
    ]
  },
  en: {
    gameTitle: 'Free Dobby',
    regHeading: 'Wizard Registration',
    regSubtitle: 'Sign the parchment before entering the Chamber of Secrets',
    labelFirstName: 'First Name',
    labelLastName: 'Last Name',
    labelHouse: 'Hogwarts House',
    selectHouse: 'Choose your house...',
    houseGryffindor: '🦁 Gryffindor',
    houseSlytherin: '🐍 Slytherin',
    houseRavenclaw: '🦅 Ravenclaw',
    houseHufflepuff: '🦡 Hufflepuff',
    btnStartDialog: 'Speak with Dobby ✨',
    hudHint: 'Find the hidden sock among the clutter in the Chamber of Secrets!',
    winTitle: '“Dobby is free!”',
    btnPlayAgain: 'Play Again 🔄',
    saving: '⏳ Recording your deed in the Hogwarts Ledger...',
    savedOk: '✅ Your score has been saved to Google Sheets!',
    savedLocal: '⚠️ Saved locally (set your Apps Script URL in script.js).',
    winMsg: (name, house, sec, clicks) =>
      `Wizard ${name} of House${house} gifted Dobby a sock in ${sec}s (${clicks} clicks)! Dobby is a free elf!`,
    dialogs: [
      {
        text: (name) => `Oh, kind wizard ${name}! Dobby is so honored to see you! Cruel masters hid Dobby’s only sock deep inside the Chamber of Secrets among old wizard clutter...`,
        options: [
          { text: 'Do not worry, Dobby! I will help you find it.', next: 1 },
          { text: 'Why will a single sock set you free?', next: 1 }
        ]
      },
      {
        text: () => `A house-elf can only be freed when presented with clothes! Dobby dreams of freedom. Are you brave enough to search the Chamber of Secrets?`,
        options: [
          { text: 'Yes! Open the Chamber of Secrets! 🗝️', start: true },
          { text: 'Let us find that sock right now! 🧦', start: true }
        ]
      }
    ]
  }
};

function setLanguage(lang) {
  currentLang = lang;
  document.getElementById('btn-uk').classList.toggle('active', lang === 'uk');
  document.getElementById('btn-en').classList.toggle('active', lang === 'en');

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (translations[lang][key]) {
      el.textContent = translations[lang][key];
    }
  });

  if (!document.getElementById('screen-dialog').classList.contains('hidden')) {
    renderDialogStep();
  }
}

// 1. Обробка форми реєстрації
document.getElementById('register-form').addEventListener('submit', (e) => {
  e.preventDefault();
  player.firstName = document.getElementById('firstName').value.trim();
  player.lastName = document.getElementById('lastName').value.trim();
  player.house = document.getElementById('house').value;

  document.getElementById('screen-register').classList.add('hidden');
  document.getElementById('screen-dialog').classList.remove('hidden');
  dialogStep = 0;
  renderDialogStep();
});

// 2. Інтерактив "Питання-відповідь" з Доббі
function renderDialogStep() {
  const t = translations[currentLang];
  const stepData = t.dialogs[dialogStep];
  document.getElementById('dobby-speech').textContent = stepData.text(player.firstName);

  const optionsContainer = document.getElementById('dialog-options');
  optionsContainer.innerHTML = '';

  stepData.options.forEach((opt) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.textContent = opt.text;
    btn.onclick = () => {
      if (opt.start) {
        startChamberGame();
      } else {
        dialogStep = opt.next;
        renderDialogStep();
      }
    };
    optionsContainer.appendChild(btn);
  });
}

// 3. Запуск пошуку шкарпетки у Таємній кімнаті
function startChamberGame() {
  document.getElementById('screen-dialog').classList.add('hidden');
  document.getElementById('screen-game').classList.remove('hidden');

  startTime = Date.now();
  clickAttempts = 0;
  timerInterval = setInterval(() => {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    document.getElementById('timer').textContent = elapsed;
  }, 500);
}

// Підрахунок промахів
document.getElementById('chamber-stage').addEventListener('click', (e) => {
  if (sockFound) return;
  clickAttempts++;
  document.getElementById('clicks').textContent = clickAttempts;
});

// 4. Клік по шкарпетці -> Анімація польоту до Доббі
document.getElementById('sock-hotspot').addEventListener('click', (e) => {
  e.stopPropagation();
  if (sockFound) return;
  sockFound = true;
  clickAttempts++;
  document.getElementById('clicks').textContent = clickAttempts;
  clearInterval(timerInterval);

  const timeSpent = Math.max(1, Math.floor((Date.now() - startTime) / 1000));
  const hotspotRect = e.target.getBoundingClientRect();
  const dobbyRect = document.getElementById('hud-dobby-img').getBoundingClientRect();

  const flyingSock = document.getElementById('flying-sock');
  flyingSock.style.left = `${hotspotRect.left}px`; flyingSock.style.top = `${hotspotRect.top}px`;
  flyingSock.classList.remove('hidden');

  // Запускаємо плавний переліт до іконки Доббі
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      flyingSock.style.left = `${dobbyRect.left}px`; flyingSock.style.top = `${dobbyRect.top}px`;
      flyingSock.style.transform = 'scale(0.65) rotate(360deg)';
    });
  });

  // Коли шкарпетка долетіла до Доббі
  setTimeout(() => {
    flyingSock.classList.add('hidden');
    document.getElementById('hud-dobby-img').src = 'assets/dobby-free.jpg';
    document.getElementById('hud-dobby-img').style.transform = 'scale(1.25)';

    setTimeout(() => {
      showVictoryScreen(timeSpent);
    }, 650);
  }, 1250);
});

// 5. Екран перемоги + відправка в Google Таблицю
async function showVictoryScreen(timeSpent) {
  document.getElementById('screen-game').classList.add('hidden');
  document.getElementById('screen-win').classList.remove('hidden');

  const t = translations[currentLang];
  const fullName = `${player.firstName}${player.lastName}`;
  document.getElementById('win-message').textContent = t.winMsg(
    fullName,
    player.house,
    timeSpent,
    clickAttempts
  );

  const statusEl = document.getElementById('save-status');
  statusEl.textContent = t.saving;

  const payload = {
    firstName: player.firstName,
    lastName: player.lastName,
    house: player.house,
    lang: currentLang.toUpperCase(),
    timeSpent: timeSpent,
    attempts: clickAttempts
  };

  if (GOOGLE_SCRIPT_URL.includes('YOUR_SCRIPT_ID')) {
    statusEl.textContent = t.savedLocal;
    return;
  }

  try {
    await fetch(GOOGLE_SCRIPT_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    statusEl.textContent = t.savedOk;
  } catch (err) {
    statusEl.textContent = t.savedLocal;
  }
}
