import { SlotService } from './slot.service';
import { DeliverySlot } from '../models/delivery-slot.model';

function slot(id: string, hour: number, assignments: DeliverySlot['assignments']): DeliverySlot {
  const date = new Date('2026-05-17T00:00:00.000Z');
  date.setUTCHours(hour);
  return { id, startsAt: date.toISOString(), assignments };
}

function seed(): DeliverySlot[] {
  return [
    slot('s1', 8, [
      { driver: { id: 'd1', name: 'Alice' }, status: 'Available',
        latestActivity: { message: 'x', timestamp: '' } },
    ]),
    slot('s2', 9, [
      { driver: { id: 'd2', name: 'Bob' }, status: 'Withdrawn', withdrawalReason: 'vehicle_issue',
        latestActivity: { message: 'x', timestamp: '' } },
    ]),
    slot('s3', 10, [
      { driver: { id: 'd3', name: 'Carol' }, status: 'Unavailable',
        latestActivity: { message: 'x', timestamp: '' } },
    ]),
  ];
}

describe('SlotService', () => {
  const day = new Date('2026-05-17T00:00:00.000Z');

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  async function loaded(): Promise<SlotService> {
    const service = new SlotService(() => seed());
    const loading = service.loadSlots(day);
    await jest.advanceTimersByTimeAsync(700);
    await loading;
    return service;
  }

  it('loadSlots resolves with seeded slots and clears the loading flag', async () => {
    const service = new SlotService(() => seed());
    const loading = service.loadSlots(day);
    expect(service.isLoading()).toBe(true);
    await jest.advanceTimersByTimeAsync(700);
    await loading;
    expect(service.isLoading()).toBe(false);
    expect(service.slots()).toHaveLength(3);
    expect(service.error()).toBeNull();
  });

  it('loadSlots records an error when the simulated fetch fails', async () => {
    const service = new SlotService(() => []);
    service.setFailureRate(1);
    const loading = service.loadSlots(day);
    await jest.advanceTimersByTimeAsync(700);
    await loading;
    expect(service.error()).toBe('Mock fetch failure');
    expect(service.isLoading()).toBe(false);
  });

  it('visibleSlots filters by status and narrows visibleAssignments to matching rows', async () => {
    const service = await loaded();
    service.setFilters(current => ({ ...current, statuses: new Set(['Withdrawn']) }));

    const views = service.visibleSlots();
    expect(views.map(view => view.id)).toEqual(['s2']);
    // The slot is included because one driver is Withdrawn, and the view
    // hides the non-matching rows. Coverage data on .assignments is untouched.
    expect(views[0].visibleAssignments.map(assignment => assignment.status)).toEqual(['Withdrawn']);
    expect(views[0].assignments).toHaveLength(1);
  });

  it('visibleSlots filters by withdrawal reason and narrows visibleAssignments', async () => {
    const service = await loaded();
    service.setFilters(current => ({ ...current, reason: 'vehicle_issue' }));

    const views = service.visibleSlots();
    expect(views.map(view => view.id)).toEqual(['s2']);
    expect(views[0].visibleAssignments).toHaveLength(1);
    const assignment = views[0].visibleAssignments[0];
    if (assignment.status === 'Withdrawn') {
      expect(assignment.withdrawalReason).toBe('vehicle_issue');
    }
  });

  it('withdraw sets the assignment status, reason, and a brief-format activity message', async () => {
    const service = await loaded();
    service.withdraw('s1', 'd1', 'vehicle_issue');

    const assignment = service.slots().find(s => s.id === 's1')!.assignments[0];
    expect(assignment.status).toBe('Withdrawn');
    if (assignment.status === 'Withdrawn') {
      expect(assignment.withdrawalReason).toBe('vehicle_issue');
    }
    expect(assignment.latestActivity.message).toMatch(
      /^Driver withdrew from slot due to vehicle issue at \d{2}:\d{2}$/,
    );
  });
});
