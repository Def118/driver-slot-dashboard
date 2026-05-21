import { Component, input } from '@angular/core';
import { WithdrawalReason, WITHDRAWAL_REASON_LABEL } from '../../models/withdrawal-reason.model';

@Component({
  selector: 'app-reason-badge',
  standalone: true,
  template: `<span class="text-xs text-red-300">{{ label }}</span>`,
})
export class ReasonBadgeComponent {
  reason = input.required<WithdrawalReason>();
  get label(): string {
    return WITHDRAWAL_REASON_LABEL[this.reason()];
  }
}
