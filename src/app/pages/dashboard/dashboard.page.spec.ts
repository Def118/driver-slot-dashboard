import { render, screen, fireEvent } from '@testing-library/angular';
import { signal } from '@angular/core';
import { DashboardPage } from './dashboard.page';
import { SlotService } from '../../services/slot.service';
import { DeliverySlot, SlotView } from '../../models/delivery-slot.model';
import { EMPTY_FILTERS, Filters } from '../../models/filters.model';

function asView(slot: DeliverySlot): SlotView {
  return { ...slot, visibleAssignments: slot.assignments };
}

function mockService() {
  const slots = signal<DeliverySlot[]>([]);
  const visibleSlots = signal<SlotView[]>([]);
  const filters = signal<Filters>(EMPTY_FILTERS);
  const selectedDay = signal<Date>(new Date('2026-05-17T00:00:00.000Z'));
  const isLoading = signal<boolean>(false);
  const error = signal<string | null>(null);
  return {
    slots, visibleSlots, filters, selectedDay, isLoading, error,
    loadSlots: jest.fn().mockResolvedValue(undefined),
    setSelectedDay: jest.fn((date: Date) => selectedDay.set(date)),
    setFilters: jest.fn((updater: (current: Filters) => Filters) => filters.update(updater)),
    withdraw: jest.fn(), selfAssign: jest.fn(), cancelWithdrawal: jest.fn(),
    markUnavailable: jest.fn(), markAvailable: jest.fn(),
    assignDriver: jest.fn(), swapDriver: jest.fn(),
    setFailureRate: jest.fn(), simulateFailedLoad: jest.fn().mockResolvedValue(undefined),
  };
}

async function setup(mock = mockService()) {
  await render(DashboardPage, {
    providers: [{ provide: SlotService, useValue: mock }],
  });
  return mock;
}

const SLOT_WITH_ALICE: DeliverySlot = {
  id: 's1',
  startsAt: '2026-05-17T08:00:00.000Z',
  assignments: [
    { driver: { id: 'd-1', name: 'Sipho Mthembu' }, status: 'Available',
      latestActivity: { message: 'Self-assigned', timestamp: '2026-05-17T08:00:00.000Z' } },
  ],
};

describe('DashboardPage', () => {
  it('renders the loading skeleton while isLoading is true', async () => {
    const mock = mockService();
    mock.isLoading.set(true);
    await setup(mock);
    expect(screen.getByTestId('loading-skeleton')).toBeInTheDocument();
    expect(screen.queryByTestId('slot-list')).not.toBeInTheDocument();
  });

  it('renders the error state and retry triggers loadSlots', async () => {
    const mock = mockService();
    mock.error.set('Failed');
    await setup(mock);
    expect(screen.getByTestId('error-state')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('retry-button'));
    expect(mock.loadSlots).toHaveBeenCalled();
  });

  it('renders the empty state when no slots match', async () => {
    const mock = mockService();
    await setup(mock);
    expect(screen.getByTestId('empty-state')).toBeInTheDocument();
  });

  it('renders one slot-card per visible slot when loaded', async () => {
    const mock = mockService();
    mock.visibleSlots.set([
      asView(SLOT_WITH_ALICE),
      asView({ id: 's2', startsAt: '2026-05-17T09:00:00.000Z', assignments: [
        { driver: { id: 'd-2', name: 'Naledi Khumalo' }, status: 'Assigned',
          latestActivity: { message: 'y', timestamp: '2026-05-17T09:00:00.000Z' } },
      ]}),
    ]);
    await setup(mock);
    expect(screen.getAllByTestId('slot-card')).toHaveLength(2);
  });

  it('manage flow: clicking a driver row and confirming a withdrawal calls withdraw with the chosen reason', async () => {
    const mock = mockService();
    mock.visibleSlots.set([asView(SLOT_WITH_ALICE)]);
    await setup(mock);

    // Alice's slot is healthy, so the card is collapsed by default. Expand it first.
    fireEvent.click(screen.getByTestId('slot-card').querySelector('button')!);
    fireEvent.click(screen.getByTestId('driver-row'));
    fireEvent.click(screen.getByTestId('manage-withdraw'));
    fireEvent.change(screen.getByTestId('manage-reason'), { target: { value: 'accident' } });
    fireEvent.click(screen.getByTestId('manage-confirm'));

    expect(mock.withdraw).toHaveBeenCalledWith('s1', 'd-1', 'accident', undefined);
  });
});
