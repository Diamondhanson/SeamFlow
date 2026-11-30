import { describe, expect, it, vi } from 'vitest';
import { ConflictException } from '@nestjs/common';
import { PlatformSettingsService } from './platform-settings.service';
import { NudgesAdminController } from './nudges-admin.controller';
import { isoWeek, weekdayIn } from '../notifications/nudges.service';

/** A settings service over an in-memory map — the DB read is not what is under test. */
function settingsWith(values: Record<string, unknown>) {
  const svc = new PlatformSettingsService({} as never, { get: () => undefined } as never);
  const store = { ...values };
  svc.get = (async (key: string, fallback: unknown) => (key in store ? store[key] : fallback)) as never;
  svc.set = (async (key: string, value: unknown) => {
    store[key] = value;
  }) as never;
  return { svc, store };
}

describe('reminder switches', () => {
  it('every reminder is OFF until it is switched on', async () => {
    const { svc } = settingsWith({});
    expect(await svc.nudgesOn()).toEqual([]);
    expect(await svc.nudgeOn('inactive')).toBe(false);
  });

  it('a switched-on reminder goes out; a switched-off one does not', async () => {
    const { svc } = settingsWith({ nudge_switches: { inactive: true, feed_upload: false } });
    expect(await svc.nudgeOn('inactive')).toBe(true);
    expect(await svc.nudgeOn('feed_upload')).toBe(false);
    expect(await svc.nudgesOn()).toEqual(['inactive']);
  });

  it('a garbled stored value reads as everything off, never everything on', async () => {
    const { svc } = settingsWith({ nudge_switches: 'yes please' });
    expect(await svc.nudgesOn()).toEqual([]);
  });

  it('the verification reminder also needs verification itself to be visible', async () => {
    const { svc } = settingsWith({
      nudge_switches: { verification: true },
      verification_visible: false,
    });
    expect(await svc.nudgeOn('verification')).toBe(false);
  });

  it('the verification reminder goes out once both are on', async () => {
    const { svc } = settingsWith({
      nudge_switches: { verification: true },
      verification_visible: true,
    });
    expect(await svc.nudgeOn('verification')).toBe(true);
  });

  describe('dashboard endpoint', () => {
    const audit = { record: vi.fn(async () => undefined) };
    const user = { id: 'staff-1' } as never;

    it('refuses to switch the verification reminder on while verification is hidden', async () => {
      const { svc } = settingsWith({ verification_visible: false });
      const ctrl = new NudgesAdminController(svc, audit as never);
      await expect(ctrl.set(user, { key: 'verification', on: true })).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('allows it once verification is visible, and can always switch it off', async () => {
      const { svc, store } = settingsWith({ verification_visible: true });
      const ctrl = new NudgesAdminController(svc, audit as never);
      await ctrl.set(user, { key: 'verification', on: true });
      expect(store.nudge_switches).toEqual({ verification: true });
      store.verification_visible = false;
      await ctrl.set(user, { key: 'verification', on: false });
      expect(store.nudge_switches).toEqual({ verification: false });
    });

    it('flipping one switch leaves the others alone, and is audited', async () => {
      const { svc, store } = settingsWith({ nudge_switches: { inactive: true } });
      const ctrl = new NudgesAdminController(svc, audit as never);
      await ctrl.set(user, { key: 'reorder', on: true });
      expect(store.nudge_switches).toEqual({ inactive: true, reorder: true });
      expect(audit.record).toHaveBeenCalledWith('staff-1', 'platform.nudge_switch', { type: 'platform' }, {
        key: 'reorder',
        on: true,
      });
    });
  });
});

describe('reminder calendar helpers', () => {
  it('names the ISO week', () => {
    expect(isoWeek(new Date('2026-11-30T10:00:00Z'))).toBe('2026-W49');
    expect(isoWeek(new Date('2027-01-01T10:00:00Z'))).toBe('2026-W53');
  });

  it('reads the weekday in the tailor’s timezone, not UTC', () => {
    // 23:30 UTC on a Sunday is already Monday in Douala (UTC+1).
    const t = new Date('2026-11-29T23:30:00Z');
    expect(weekdayIn('UTC', t)).toBe('Sun');
    expect(weekdayIn('Africa/Douala', t)).toBe('Mon');
  });
});
