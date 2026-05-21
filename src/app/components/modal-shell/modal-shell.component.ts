import {
  Component, ElementRef, ChangeDetectionStrategy, effect, inject, input, output,
} from '@angular/core';

let nextModalId = 0;

@Component({
  selector: 'app-modal-shell',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './modal-shell.component.html',
  host: {
    '(document:keydown.escape)': 'onEsc()',
  },
})
export class ModalShellComponent {
  open = input.required<boolean>();
  title = input<string>('');

  readonly closed = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly titleId = `modal-title-${++nextModalId}`;

  constructor() {
    effect(() => {
      if (this.open()) {
        queueMicrotask(() => this.focusFirst());
      }
    });
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closed.emit();
    }
  }

  onEsc(): void {
    if (this.open()) {
      this.closed.emit();
    }
  }

  private focusFirst(): void {
    const root = this.host.nativeElement;
    const el = root.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    el?.focus();
  }
}
