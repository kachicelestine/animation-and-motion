import { Alignment, Fit, Layout, Rive, RuntimeLoader, StateMachineInputType } from '@rive-app/canvas';
// Serve the WebAssembly runtime ourselves; by default it is fetched from a CDN.
import wasmUrl from '@rive-app/canvas/rive.wasm?url';
import fallbackUrl from '@rive-app/canvas/rive_fallback.wasm?url';
import { $ } from '@lab/util';

RuntimeLoader.setWasmUrl(wasmUrl);
RuntimeLoader.setWasmFallbackUrl(fallbackUrl);
RuntimeLoader.setWasmThreadsUrl(null);

const SAMPLE = 'https://cdn.rive.app/animations/vehicles.riv';
const canvas = $<HTMLCanvasElement>('#rive');
const status = $('#status');
let rive: Rive | null = null;

function button(label: string, onClick: () => void, pressed?: boolean) {
  const b = document.createElement('button');
  b.className = 'btn';
  b.textContent = label;
  if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
  b.addEventListener('click', onClick);
  return b;
}

function showInputs(machine: string) {
  const host = $('#inputs');
  host.replaceChildren();
  for (const input of rive?.stateMachineInputs(machine) ?? []) {
    const row = document.createElement('div');
    row.className = 'row';
    if (input.type === StateMachineInputType.Trigger) {
      row.append(button(`fire ${input.name}`, () => input.fire()));
    } else if (input.type === StateMachineInputType.Boolean) {
      const label = document.createElement('label');
      const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: Boolean(input.value) });
      box.addEventListener('change', () => { input.value = box.checked; });
      label.append(box, ` ${input.name}`);
      row.append(label);
    } else {
      const label = document.createElement('label');
      const range = Object.assign(document.createElement('input'), { type: 'range', min: '0', max: '100', value: String(input.value) });
      range.addEventListener('input', () => { input.value = Number(range.value); });
      label.append(`${input.name} `, range);
      row.append(label);
    }
    host.append(row);
  }
  if (!host.children.length) host.textContent = 'This state machine has no inputs.';
}

function buildPanel() {
  if (!rive) return;
  const anims = $('#anims');
  const machines = $('#machines');
  anims.replaceChildren(...rive.animationNames.map((name) => button(name, () => {
    rive!.stop();
    rive!.play(name);
    status.textContent = `playing animation “${name}”`;
  })));
  machines.replaceChildren(...rive.stateMachineNames.map((name) => button(name, () => {
    rive!.stop();
    rive!.play(name);
    showInputs(name);
    status.textContent = `running state machine “${name}”`;
  })));
  const first = rive.stateMachineNames[0];
  if (first) showInputs(first);
}

function load(source: { src: string } | { buffer: ArrayBuffer }, label: string) {
  rive?.cleanup();
  status.textContent = `loading ${label}…`;
  const r = new Rive({
    ...source,
    canvas,
    autoplay: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
    onLoad: () => {
      r.resizeDrawingSurfaceToCanvas();
      // Prefer the first state machine if the file has one, else the first animation.
      const sm = r.stateMachineNames[0];
      if (sm) r.play(sm);
      status.textContent = `${label}: ${r.animationNames.length} animations, ${r.stateMachineNames.length} state machines`;
      buildPanel();
    },
    onLoadError: () => { status.textContent = `Could not load ${label}. Offline? Open a local .riv file instead.`; },
  });
  rive = r;
}

new ResizeObserver(() => rive?.resizeDrawingSurfaceToCanvas()).observe(canvas);
$('#sample').addEventListener('click', () => load({ src: SAMPLE }, 'vehicles.riv'));
$<HTMLInputElement>('#file').addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) load({ buffer: await file.arrayBuffer() }, file.name);
});
load({ src: SAMPLE }, 'vehicles.riv');
