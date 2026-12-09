const burgerBtn = document.getElementById('burgerBtn');
const labsMenu = document.getElementById('labsMenu');

if (burgerBtn && labsMenu) {
  burgerBtn.addEventListener('click', () => {
    burgerBtn.classList.toggle('header__burger-button--active');
    labsMenu.classList.toggle('labs-menu--open');
  });
}

const wordInput = document.getElementById('wordInput');
const parseBtn = document.getElementById('parseBtn');
const block2 = document.getElementById('block2');
const block3 = document.getElementById('block3');
const outputArea = document.getElementById('outputArea');

function getRandomColor() {
  const h = Math.floor(Math.random() * 360);
  return `hsl(${h}, 80%, 65%)`;
}

parseBtn.addEventListener('click', () => {
  block2.innerHTML = '';
  block3.innerHTML = '';
  outputArea.innerHTML = '';

  const rawString = wordInput.value;
  if (!rawString.trim()) return;

  const parts = rawString
    .split(/[-–—]/)
    .map(str => str.trim())
    .filter(str => str.length > 0);

  const lowerWords = [];
  const upperWords = [];
  const numbers = [];

  parts.forEach(item => {
    if (!isNaN(item) && !isNaN(parseFloat(item))) {
      numbers.push(Number(item));
    } else {
      const firstChar = item.charAt(0);
      if (firstChar === firstChar.toUpperCase() && firstChar !== firstChar.toLowerCase()) {
        upperWords.push(item);
      } else {
        lowerWords.push(item);
      }
    }
  });

  lowerWords.sort((a, b) => a.localeCompare(b, 'ru'));
  upperWords.sort((a, b) => a.localeCompare(b, 'ru'));
  numbers.sort((a, b) => a - b);

  const assocArray = {};
  const orderedKeys = [];

  lowerWords.forEach((word, idx) => {
    const key = `a${idx + 1}`;
    assocArray[key] = word;
    orderedKeys.push(key);
  });

  upperWords.forEach((word, idx) => {
    const key = `b${idx + 1}`;
    assocArray[key] = word;
    orderedKeys.push(key);
  });

  numbers.forEach((num, idx) => {
    const key = `n${idx + 1}`;
    assocArray[key] = String(num);
    orderedKeys.push(key);
  });

  orderedKeys.forEach((key, index) => {
    const word = assocArray[key];
    const el = document.createElement('div');
    el.className = 'word-item';
    el.textContent = `${key} ${word}`;

    const initialColor = getRandomColor();
    el.style.backgroundColor = initialColor;

    el.dataset.key = key;
    el.dataset.word = word;
    el.dataset.order = index; 
    el.dataset.initialColor = initialColor; 
    el.dataset.zone = 'block2';

    makeInteractive(el);
    block2.appendChild(el);
  });
});

function insertSortedIntoBlock2(el) {
  const order = Number(el.dataset.order);
  const children = Array.from(block2.children);
  let inserted = false;

  for (const child of children) {
    if (Number(child.dataset.order) > order) {
      block2.insertBefore(el, child);
      inserted = true;
      break;
    }
  }

  if (!inserted) {
    block2.appendChild(el);
  }
}

function makeInteractive(el) {
  let isDragging = false;
  let hasMoved = false;
  let startX = 0;
  let startY = 0;
  let offsetX = 0;
  let offsetY = 0;

  el.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return; 
    isDragging = true;
    hasMoved = false;
    startX = e.clientX;
    startY = e.clientY;

    const rect = el.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;

    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;

    const dx = Math.abs(e.clientX - startX);
    const dy = Math.abs(e.clientY - startY);

    if (!hasMoved && (dx > 4 || dy > 4)) {
      hasMoved = true;
      el.style.position = 'fixed';
      el.style.zIndex = '1000';
      el.style.margin = '0';
      document.body.appendChild(el);
    }

    if (hasMoved) {
      el.style.left = `${e.clientX - offsetX}px`;
      el.style.top = `${e.clientY - offsetY}px`;


      const elemRect = el.getBoundingClientRect();
      const centerX = elemRect.left + elemRect.width / 2;
      const centerY = elemRect.top + elemRect.height / 2;

      const rect3 = block3.getBoundingClientRect();
      const rect2 = block2.getBoundingClientRect();

      const inBlock3 =
        centerX >= rect3.left &&
        centerX <= rect3.right &&
        centerY >= rect3.top &&
        centerY <= rect3.bottom;

      const inBlock2 =
        centerX >= rect2.left &&
        centerX <= rect2.right &&
        centerY >= rect2.top &&
        centerY <= rect2.bottom;


        if (inBlock3) {
        el.style.border = '3px solid red';
      } else if (inBlock2) {
        el.style.border = '3px solid green';
      } else {
        el.style.border = 'none';
      }
        
    }
  });

  document.addEventListener('mouseup', (e) => {
    if (!isDragging) return;
    isDragging = false;

    if (hasMoved) {
      const elemRect = el.getBoundingClientRect();
      const centerX = elemRect.left + elemRect.width / 2;
      const centerY = elemRect.top + elemRect.height / 2;

      const rect3 = block3.getBoundingClientRect();
      const rect2 = block2.getBoundingClientRect();

      const inBlock3 =
        centerX >= rect3.left &&
        centerX <= rect3.right &&
        centerY >= rect3.top &&
        centerY <= rect3.bottom;

      const inBlock2 =
        centerX >= rect2.left &&
        centerX <= rect2.right &&
        centerY >= rect2.top &&
        centerY <= rect2.bottom;

      if (inBlock3) {
        block3.appendChild(el);
        el.dataset.zone = 'block3';
        el.style.position = 'absolute';
        el.style.zIndex = '10';

        let newLeft = elemRect.left - rect3.left;
        let newTop = elemRect.top - rect3.top;
        newLeft = Math.max(0, Math.min(newLeft, block3.clientWidth - el.offsetWidth));
        newTop = Math.max(0, Math.min(newTop, block3.clientHeight - el.offsetHeight));

        el.style.left = `${newLeft}px`;
        el.style.top = `${newTop}px`;

        el.style.backgroundColor = '#cccccc';
      } else if (inBlock2 || el.dataset.zone === 'block2') {
        el.dataset.zone = 'block2';
        el.style.position = 'static';
        el.style.left = '';
        el.style.top = '';
        el.style.zIndex = '';
        el.style.backgroundColor = el.dataset.initialColor;
        insertSortedIntoBlock2(el);
      } else {
        if (el.dataset.zone === 'block3') {
          block3.appendChild(el);
          el.style.position = 'absolute';
          el.style.zIndex = '10';
          let newLeft = Math.max(0, Math.min(elemRect.left - rect3.left, block3.clientWidth - el.offsetWidth));
          let newTop = Math.max(0, Math.min(elemRect.top - rect3.top, block3.clientHeight - el.offsetHeight));
          el.style.left = `${newLeft}px`;
          el.style.top = `${newTop}px`;
          el.style.backgroundColor = '#cccccc';
        }
      }
    } else {
      if (el.dataset.zone === 'block3') {
        const span = document.createElement('span');
        span.textContent = el.dataset.word;
        span.style.color = el.dataset.initialColor;
        outputArea.appendChild(span);
      }
    }
  });
}