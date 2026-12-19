const NAMES = ['Nebula', 'Coral', 'Moss', 'Amber'];
const id = Number(document.documentElement.dataset.id ?? 0);
document.getElementById('name')!.textContent = NAMES[id] ?? 'Unknown';
document.getElementById('n')!.textContent = String(id);
