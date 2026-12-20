document.querySelectorAll('.screenshot-card img').forEach((image) => {
  image.addEventListener('error', () => {
    image.style.display = 'none';
  });

  image.addEventListener('click', () => openViewer(image));
});

const viewer = document.querySelector('.viewer');
const viewerImage = document.querySelector('.viewer-image');
const viewerClose = document.querySelector('.viewer-close');
const viewerStage = document.querySelector('.viewer-stage');
const pointers = new Map();

let scale = 1;
let panX = 0;
let panY = 0;
let lastPoint = null;
let pinchDistance = null;
let pinchScale = 1;

function applyViewerTransform() {
  viewerImage.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
}

function resetViewerTransform() {
  scale = 1;
  panX = 0;
  panY = 0;
  applyViewerTransform();
}

function openViewer(image) {
  viewerImage.src = image.src;
  viewerImage.alt = image.alt;
  resetViewerTransform();
  viewer.showModal();
}

function closeViewer() {
  if (viewer.open) {
    viewer.close();
  }
  pointers.clear();
  resetViewerTransform();
}

function clampScale(value) {
  return Math.min(6, Math.max(1, value));
}

function distanceBetweenPointers() {
  const points = [...pointers.values()];
  if (points.length < 2) return null;
  return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
}

viewerClose.addEventListener('click', closeViewer);

viewer.addEventListener('click', (event) => {
  if (event.target === viewer) closeViewer();
});

viewer.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeViewer();
});

viewerStage.addEventListener('wheel', (event) => {
  event.preventDefault();
  const zoomFactor = Math.exp(-event.deltaY * .004);
  scale = clampScale(scale * zoomFactor);
  applyViewerTransform();
}, { passive: false });

viewerStage.addEventListener('pointerdown', (event) => {
  viewerStage.setPointerCapture(event.pointerId);
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  lastPoint = { x: event.clientX, y: event.clientY };
  viewerImage.classList.add('dragging');

  if (pointers.size === 2) {
    pinchDistance = distanceBetweenPointers();
    pinchScale = scale;
  }
});

viewerStage.addEventListener('pointermove', (event) => {
  if (!pointers.has(event.pointerId)) return;
  pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

  if (pointers.size === 2 && pinchDistance) {
    const nextDistance = distanceBetweenPointers();
    scale = clampScale(pinchScale * (nextDistance / pinchDistance));
    applyViewerTransform();
    return;
  }

  if (lastPoint && pointers.size === 1) {
    panX += event.clientX - lastPoint.x;
    panY += event.clientY - lastPoint.y;
    lastPoint = { x: event.clientX, y: event.clientY };
    applyViewerTransform();
  }
});

function releasePointer(event) {
  pointers.delete(event.pointerId);
  if (pointers.size === 1) {
    const point = [...pointers.values()][0];
    lastPoint = { x: point.x, y: point.y };
  } else {
    lastPoint = null;
  }
  if (pointers.size < 2) pinchDistance = null;
  if (pointers.size === 0) viewerImage.classList.remove('dragging');
}

viewerStage.addEventListener('pointerup', releasePointer);
viewerStage.addEventListener('pointercancel', releasePointer);

viewerStage.addEventListener('dblclick', resetViewerTransform);
