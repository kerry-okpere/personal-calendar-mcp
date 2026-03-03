import { Module } from '@nestjs/common';
import { CalendarService } from './calendar.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  controllers: [],
  providers: [CalendarService],
  imports: [AuthModule],
  exports: [CalendarService],
})
export class CalendarModule {}
