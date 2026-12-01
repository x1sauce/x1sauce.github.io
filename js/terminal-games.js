const SIZE = 18;
const CELL = 20;
const directions = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
};

export function createSnakeGame({ dialog, canvas, startButton, pauseButton, scoreElement, statusElement }) {
  const context = canvas.getContext('2d');
  let snake = [];
  let food = { x: 12, y: 9 };
  let direction = [1, 0];
  let nextDirection = direction;
  let timer = null;
  let running = false;
  let paused = false;
  let score = 0;

  function render() {
    if (!context) return;
    const style = getComputedStyle(document.body);
    context.fillStyle = style.getPropertyValue('--pane').trim();
    context.fillRect(0, 0, SIZE * CELL, SIZE * CELL);
    context.fillStyle = style.getPropertyValue('--line').trim();
    for (let i = 1; i < SIZE; i++) {
      context.fillRect(i * CELL, 0, 1, SIZE * CELL);
      context.fillRect(0, i * CELL, SIZE * CELL, 1);
    }
    context.fillStyle = style.getPropertyValue('--danger').trim();
    context.fillRect(food.x * CELL + 3, food.y * CELL + 3, CELL - 6, CELL - 6);
    context.fillStyle = style.getPropertyValue('--accent').trim();
    for (const segment of snake) context.fillRect(segment.x * CELL + 2, segment.y * CELL + 2, CELL - 4, CELL - 4);
  }

  function setStatus(message) { statusElement.textContent = message; }
  function stop(message) {
    clearInterval(timer);
    timer = null;
    running = false;
    paused = false;
    pauseButton.disabled = true;
    pauseButton.textContent = 'Pause';
    if (message) setStatus(message);
  }
  function occupied(x, y, length = snake.length) {
    for (let i = 0; i < length; i++) if (snake[i].x === x && snake[i].y === y) return true;
    return false;
  }
  function placeFood() {
    const total = SIZE * SIZE;
    if (snake.length === total) { stop('You filled the board! Press Start / Reset to play again.'); return; }
    let index = Math.floor(Math.random() * (total - snake.length));
    for (let cell = 0; cell < total; cell++) {
      const x = cell % SIZE, y = Math.floor(cell / SIZE);
      if (!occupied(x, y)) {
        if (index === 0) { food = { x, y }; return; }
        index--;
      }
    }
  }
  function tick() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction[0], y: snake[0].y + direction[1] };
    const ate = head.x === food.x && head.y === food.y;
    if (head.x < 0 || head.x >= SIZE || head.y < 0 || head.y >= SIZE || occupied(head.x, head.y, snake.length - (ate ? 0 : 1))) {
      stop(`Game over. Score: ${score}. Press Start / Reset to try again.`);
      return;
    }
    snake.unshift(head);
    if (ate) {
      score++;
      scoreElement.textContent = String(score);
      placeFood();
    } else snake.pop();
    render();
  }
  function pause() {
    if (!running) return;
    paused = !paused;
    if (paused) { clearInterval(timer); timer = null; setStatus('Paused. Press Space or Resume.'); }
    else { timer = setInterval(tick, 135); setStatus('Playing. Use arrows or WASD.'); }
    pauseButton.textContent = paused ? 'Resume' : 'Pause';
  }
  function steer(key) {
    const vector = directions[key];
    if (!running || paused || !vector) return false;
    if (vector[0] === -direction[0] && vector[1] === -direction[1]) return true;
    nextDirection = vector;
    return true;
  }
  function onKeydown(event) {
    if (!dialog.open || !running || event.altKey || event.ctrlKey || event.metaKey) return;
    if ((event.key === ' ' || event.key.toLowerCase() === 'p') && !(event.target instanceof HTMLButtonElement)) { event.preventDefault(); pause(); return; }
    if (steer(event.key.length === 1 ? event.key.toLowerCase() : event.key)) event.preventDefault();
  }
  function start() {
    stop();
    snake = [{ x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 9 }];
    direction = directions.ArrowRight;
    nextDirection = direction;
    score = 0;
    scoreElement.textContent = '0';
    placeFood();
    running = true;
    pauseButton.disabled = false;
    setStatus('Playing. Use arrows or WASD.');
    render();
    timer = setInterval(tick, 135);
    canvas.focus();
  }
  startButton.addEventListener('click', start);
  pauseButton.addEventListener('click', pause);
  dialog.querySelectorAll('[data-direction]').forEach(button => {
    button.addEventListener('click', () => steer(button.dataset.direction));
  });
  dialog.addEventListener('close', () => { stop('Press Start to play.'); document.removeEventListener('keydown', onKeydown); });
  return {
    open() {
      stop('Press Start to play.');
      snake = [{ x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 9 }];
      score = 0;
      scoreElement.textContent = '0';
      food = { x: 12, y: 9 };
      render();
      document.addEventListener('keydown', onKeydown);
      startButton.focus();
    },
    refresh: render,
  };
}
