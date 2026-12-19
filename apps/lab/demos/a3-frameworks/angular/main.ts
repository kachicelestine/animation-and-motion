// The JIT compiler lets Angular compile templates in the browser, so this page
// runs in the shared Vite app without the Angular CLI. A real app would use the CLI (AOT).
import '@angular/compiler';
import { Component, computed, signal, type AnimationCallbackEvent } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

type Toast = { id: number; text: string; kind: 'info' | 'success' | 'warn' };
const MESSAGES: Omit<Toast, 'id'>[] = [
  { text: 'Saved draft', kind: 'info' },
  { text: 'Upload complete', kind: 'success' },
  { text: 'Low battery', kind: 'warn' },
  { text: 'New comment', kind: 'info' },
];

class App {
  toasts = signal<Toast[]>([{ id: 1, text: 'Welcome back', kind: 'info' }]);
  private nextId = 2;
  open = signal(true);
  count = signal(0);
  tags = signal(['css', 'waapi', 'gsap', 'motion']);
  doubled = computed(() => this.count() * 2);

  addToast() {
    const msg = MESSAGES[this.nextId % MESSAGES.length];
    this.toasts.update((list) => [{ id: this.nextId++, ...msg }, ...list]);
  }
  dismiss(id: number) {
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }
  removeTag(tag: string) {
    this.tags.update((list) => list.filter((t) => t !== tag));
  }
  resetTags() {
    this.tags.set(['css', 'waapi', 'gsap', 'motion']);
  }

  // The function form of (animate.leave): animate any way you like, then tell
  // Angular it may remove the element.
  spinOut(event: AnimationCallbackEvent) {
    event.target
      .animate([{ transform: 'none', opacity: 1 }, { transform: 'rotate(-20deg) scale(.2)', opacity: 0 }], { duration: 350, easing: 'ease-in' })
      .finished.then(() => event.animationComplete());
  }
}

Component({
  selector: 'app-root',
  template: `
    <main class="page">
      <header class="demo-header">
        <div class="eyebrow">A3 · Framework-native</div>
        <h1>Angular <code>animate.enter</code> / <code>animate.leave</code></h1>
        <p>Since v20.2, Angular animates with plain CSS. <code>animate.enter="cls"</code> adds a class when an element is created. <code>animate.leave="cls"</code> adds a class and waits for its animation before removing the element. The old <code>&#64;angular/animations</code> DSL is deprecated.</p>
      </header>
      <div class="grid two">
        <section class="card">
          <h2>Toasts (CSS keyframes)</h2>
          <button class="btn primary" (click)="addToast()">Add toast</button>
          <ul class="toasts">
            @for (t of toasts(); track t.id) {
              <li class="toast" [class.success]="t.kind === 'success'" [class.warn]="t.kind === 'warn'" animate.enter="toast-enter" animate.leave="toast-leave">
                <span>{{ t.text }} #{{ t.id }}</span>
                <button aria-label="Dismiss" (click)="dismiss(t.id)">×</button>
              </li>
            }
          </ul>
        </section>

        <section class="card">
          <h2>&#64;if panel (CSS transitions)</h2>
          <button class="btn" (click)="open.set(!open())">{{ open() ? 'Hide' : 'Show' }} panel</button>
          @if (open()) {
            <div class="panel" animate.enter="panel-enter" animate.leave="panel-leave">
              <p>This panel uses <code>transition</code> + <code>&#64;starting-style</code> for enter, and a transition to the leave class for exit.</p>
            </div>
          }
        </section>

        <section class="card">
          <h2>Function form: <code>(animate.leave)</code></h2>
          <div class="chips">
            @for (tag of tags(); track tag) {
              <span class="chip" role="button" tabindex="0" animate.enter="toast-enter" (animate.leave)="spinOut($event)" (click)="removeTag(tag)">{{ tag }}</span>
            }
          </div>
          <button class="btn" (click)="resetTags()">Reset</button>
          <p class="readout">Click a chip. A WAAPI animation runs, then <code>event.animationComplete()</code> lets Angular remove it.</p>
        </section>

        <section class="card">
          <h2>Signals drive the view</h2>
          <div class="counter">{{ count() }} × 2 = {{ doubled() }}</div>
          <div class="row">
            <button class="btn" (click)="count.set(count() - 1)">−1</button>
            <button class="btn primary" (click)="count.set(count() + 1)">+1</button>
          </div>
          <p class="readout">Zoneless change detection (the default since v21): signals tell Angular exactly what changed.</p>
        </section>
      </div>
    </main>
  `,
})(App);

bootstrapApplication(App).catch((err) => {
  console.error(err);
  document.body.insertAdjacentHTML('beforeend', `<pre class="support no">${String(err)}</pre>`);
});
