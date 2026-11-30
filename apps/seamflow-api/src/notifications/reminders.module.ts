import { Module } from '@nestjs/common';
import { NotificationsModule } from './notifications.module';
import { PlatformSettingsModule } from '../subscriptions/platform-settings.module';
import { RemindersService } from './reminders.service';
import { NudgesService } from './nudges.service';

// Hosts the hourly order-due reminder cron. Kept separate from the HTTP
// notifications module so the scheduler is easy to find and disable.
@Module({
  imports: [NotificationsModule, PlatformSettingsModule],
  // NudgesService: the gentle "come back" pushes. Same reason to live here.
  providers: [RemindersService, NudgesService],
  exports: [RemindersService],
})
export class RemindersModule {}
