// ============================================================================
// Platform switches, read constantly and changed rarely.
//
// The enforcement switch is checked on every gated request, so it is cached
// for a few seconds rather than queried each time. The cache is short on
// purpose: when someone turns the caps ON from the dashboard, the platform
// should follow within seconds, not after a deploy or a restart.
//
// Writes go through the ops dashboard (staff only) and record who flipped it.
// ============================================================================

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { eq } from 'drizzle-orm';
import {
  defaultPrices,
  NUDGE_KEYS,
  NudgeSwitchesSchema,
  PriceTableSchema,
  type NudgeKey,
  type NudgeSwitches,
  type PriceTable,
} from '@seamflow/schemas';
import { DbService } from '../db/db.service';
import { platformSettings } from '../db/schema';

export const ENFORCEMENT_KEY = 'subscription_enforcement';
export const VERIFICATION_KEY = 'verification_visible';
export const PRICES_KEY = 'subscription_prices';
export const NUDGES_KEY = 'nudge_switches';
const CACHE_MS = 15_000;

@Injectable()
export class PlatformSettingsService {
  private readonly logger = new Logger(PlatformSettingsService.name);
  private cache = new Map<string, { value: unknown; at: number }>();

  constructor(
    private readonly dbService: DbService,
    private readonly config: ConfigService,
  ) {}

  async get<T>(key: string, fallback: T): Promise<T> {
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit.value as T;
    try {
      const rows = await this.dbService.db
        .select({ value: platformSettings.value })
        .from(platformSettings)
        .where(eq(platformSettings.key, key))
        .limit(1);
      const value = (rows[0]?.value ?? fallback) as T;
      this.cache.set(key, { value, at: Date.now() });
      return value;
    } catch (err) {
      // A settings read must never take a request down. Falling back to the
      // safe default (gates OFF) is the right failure: a database blip should
      // not start blocking tailors.
      this.logger.warn(`Could not read setting ${key}: ${(err as Error).message}`);
      return fallback;
    }
  }

  async set(key: string, value: unknown, updatedBy: string | null): Promise<void> {
    await this.dbService.db
      .insert(platformSettings)
      .values({ key, value, updatedBy, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: platformSettings.key,
        set: { value, updatedBy, updatedAt: new Date() },
      });
    this.cache.delete(key);
    this.logger.log(`Setting ${key} = ${JSON.stringify(value)} (by ${updatedBy ?? 'system'})`);
  }

  /**
   * Are the Free caps and premium gates live?
   *
   * The dashboard switch is the source of truth. SUBSCRIPTION_ENFORCEMENT in
   * the environment stays as an override for a server that must have them on
   * regardless — it can force them ON, never off, so a misread setting cannot
   * silently disable a live paywall.
   */
  async enforcementOn(): Promise<boolean> {
    if (this.config.get<boolean>('SUBSCRIPTION_ENFORCEMENT') === true) return true;
    return this.get<boolean>(ENFORCEMENT_KEY, false);
  }

  /**
   * Should the app offer verification at all?
   *
   * Phone confirmation is step one of two, and it costs money per code. Until
   * that is funded, every invitation in the app leads to a step that answers
   * 403 — so the honest thing is to show nothing rather than an invitation we
   * cannot honour. This switch hides the whole surface: the home prompt, the
   * Settings rows, and the screens behind them.
   *
   * OFF by default, and off is also what a failed read falls back to. A
   * database blip must not start advertising a feature that cannot run.
   *
   * It is deliberately separate from whether an OTP provider is CONFIGURED.
   * A provider can be wired up and still have no credit, which is exactly the
   * state this exists for; both have to be true before anyone is invited.
   */
  async verificationVisible(): Promise<boolean> {
    return this.get<boolean>(VERIFICATION_KEY, false);
  }

  /**
   * The reminder switches, as stored. Absent or unreadable means OFF: a
   * database blip must never start buzzing every phone on the platform.
   */
  async nudgeSwitches(): Promise<NudgeSwitches> {
    const raw = await this.get<unknown>(NUDGES_KEY, {});
    const parsed = NudgeSwitchesSchema.safeParse(raw ?? {});
    return parsed.success ? (parsed.data as NudgeSwitches) : {};
  }

  /**
   * May this reminder go out right now?
   *
   * The verification reminder also needs verification itself to be visible.
   * Its switch can only be turned on while that is true, but verification can
   * be hidden again afterwards — and from then on the reminder must stop too,
   * without anyone having to remember to flip it.
   */
  async nudgeOn(key: NudgeKey): Promise<boolean> {
    const switches = await this.nudgeSwitches();
    if (switches[key] !== true) return false;
    if (key === 'verification') return this.verificationVisible();
    return true;
  }

  /** Every reminder that may go out right now. */
  async nudgesOn(): Promise<NudgeKey[]> {
    const out: NudgeKey[] = [];
    for (const k of NUDGE_KEYS) if (await this.nudgeOn(k)) out.push(k);
    return out;
  }

  /**
   * What to charge, right now.
   *
   * Parsed rather than trusted: this row decides what a tailor is asked for
   * and what the provider collects, and it is edited by hand from a web form.
   * Anything that does not satisfy the schema is ignored in favour of the
   * prices compiled into this build, which are always a real, sane set.
   */
  async prices(): Promise<PriceTable> {
    const raw = await this.get<unknown>(PRICES_KEY, null);
    if (raw == null) return defaultPrices();
    const parsed = PriceTableSchema.safeParse(raw);
    if (!parsed.success) {
      this.logger.error(
        `Stored subscription prices are invalid, using the build defaults: ${parsed.error.message}`,
      );
      return defaultPrices();
    }
    return parsed.data;
  }
}
