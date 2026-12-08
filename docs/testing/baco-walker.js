
/**
 * Clima G — Baco Walker
 * Mascota animada dentro de la simulación atmosférica.
 */

(() => {
  'use strict';

  const SELECTOR = '#envLayer';
  const SIZE = 30;
  const SPEED = 22;

  let frameId = null;
  let observer = null;
  let baco = null;
  let container = null;
  let startTime = 0;

  function crearBaco() {
    container = document.querySelector(SELECTOR);
    if (!container) return;

    detener();

    baco = document.createElement('span');
    baco.className = 'baco-walker';
    baco.textContent = '🐢';
    baco.setAttribute('role', 'img');
    baco.setAttribute('aria-label', 'Baco caminando por la simulación atmosférica');

    Object.assign(baco.style, {
      position: 'absolute',
      zIndex: '3',
      width: `${SIZE}px`,
      height: `${SIZE}px`,
      display: 'grid',
      placeItems: 'center',
      fontSize: '25px',
      pointerEvents: 'none',
      userSelect: 'none',
      filter: 'drop-shadow(0 2px 3px rgba(0,0,0,.45))',
      willChange: 'transform'
    });

    container.appendChild(baco);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      baco.style.left = '6px';
      baco.style.bottom = '4px';
      return;
    }

    startTime = performance.now();
    frameId = requestAnimationFrame(animar);
  }

  function animar(now) {
    if (!baco || !baco.isConnected || !container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const maxX = Math.max(0, width - SIZE - 8);
    const maxY = Math.max(0, height - SIZE - 8);
    const perimeter = Math.max(1, 2 * (maxX + maxY));

    let distance = ((now - startTime) / 1000 * SPEED) % perimeter;

    let x = 4;
    let y = maxY + 4;
    let rotation = 0;
    let mirror = '';

    if (distance < maxX) {
      x += distance;
    } else if ((distance -= maxX) < maxY) {
      x += maxX;
      y -= distance;
      rotation = -90;
    } else if ((distance -= maxY) < maxX) {
      x += maxX - distance;
      y = 4;
      mirror = ' scaleX(-1)';
    } else {
      distance -= maxX;
      y = 4 + distance;
      rotation = 90;
    }

    baco.style.transform =
      `translate3d(${x}px, ${y}px, 0) rotate(${rotation}deg)${mirror}`;

    frameId = requestAnimationFrame(animar);
  }

  function detener() {
    if (frameId !== null) {
      cancelAnimationFrame(frameId);
      frameId = null;
    }

    if (baco) {
      baco.remove();
      baco = null;
    }
  }

  function iniciar() {
    if (observer) observer.disconnect();

    container = document.querySelector(SELECTOR);
    if (!container) return;

    observer = new MutationObserver(() => {
      if (!container.contains(baco)) crearBaco();
    });

    observer.observe(container, { childList: true });

    crearBaco();
  }

  window.BacoWalker = {
    iniciar,
    detener
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
