import { Body, ConflictException, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { createZodDto } from 'nestjs-zod';
import { SetNudgeSwitchSchema } from '@seamflow/schemas';
import { StaffGuard } from '../common/staff.guard';
import { AdminAuditService } from '../admin/admin-audit.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthedUser } from '../auth/auth.types';
import { NUDGES_KEY, PlatformSettingsService } from './platform-settings.service';

class SetNudgeSwitchDto extends createZodDto(SetNudgeSwitchSchema) {}

/**
 * The reminder switches behind the ops dashboard.
 *
 * One switch per reminder, all OFF until someone turns them on. Flipping one
 * takes effect on the scheduler's next run (the setting is cached for 15 s),
 * with no deploy and no app update. Every flip is audited, like the paywall and
 * verification switches beside it.
 */
@Controller('admin/nudges')
@UseGuards(StaffGuard)
export class NudgesAdminController {
  constructor(
    private readonly settings: PlatformSettingsService,
    private readonly audit: AdminAuditService,
  ) {}

  @Get()
  async state() {
    return {
      switches: await this.settings.nudgeSwitches(),
      verificationVisible: await this.settings.verificationVisible(),
    };
  }

  @Post()
  async set(@CurrentUser() user: AuthedUser, @Body() body: SetNudgeSwitchDto) {
    // The verification reminder invites tailors into the verification flow,
    // so it may only be switched on while that flow is actually offered.
    if (body.key === 'verification' && body.on && !(await this.settings.verificationVisible())) {
      throw new ConflictException(
        'Turn verification on first. The verification reminder can only be switched on while verification is visible.',
      );
    }
    const next = { ...(await this.settings.nudgeSwitches()), [body.key]: body.on };
    await this.settings.set(NUDGES_KEY, next, user.id);
    await this.audit.record(user.id, 'platform.nudge_switch', { type: 'platform' }, {
      key: body.key,
      on: body.on,
    });
    return this.state();
  }
}
