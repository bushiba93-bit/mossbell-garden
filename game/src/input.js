// Mossbell Garden — input: mouse clicks on the beds, keyboard shortcuts
// for every tool. The game never reads the keyboard anywhere else.
import { TOOLS } from './config.js';
import { plotAtPoint } from './render.js';

/** Wire the canvas and the keyboard to the game's hooks. */
export function createInput(canvas, hooks) {
  let hover = -1;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    const index = plotAtPoint(p.x, p.y);
    if (index !== hover) {
      hover = index;
      hooks.onHover(index);
    }
  });

  canvas.addEventListener('mouseleave', () => {
    hover = -1;
    hooks.onHover(-1);
  });

  canvas.addEventListener('click', (event) => {
    const p = canvasPoint(event);
    const index = plotAtPoint(p.x, p.y);
    if (index >= 0) hooks.onPlot(index);
  });

  document.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const tool = TOOLS.find((t) => t.key === key);
    if (tool !== undefined) {
      hooks.onTool(tool.id);
      return;
    }
    if (key === 'n') hooks.onEndDay();
    else if (key === 'r') hooks.onRefill();
    else if (key === 's') hooks.onSell();
    else if (key === 'b') hooks.onShop();
    else if (key === 'm') hooks.onMute();
    else if (key === 'enter' && hover >= 0) hooks.onPlot(hover);
  });

  return {
    getHover() {
      return hover;
    },
  };
}
