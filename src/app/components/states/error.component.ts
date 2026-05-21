import { Component, input, output, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-error',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './error.component.html',
})
export class ErrorComponent {
  message = input<string>('Something went wrong.');
  readonly retry = output<void>();
}
