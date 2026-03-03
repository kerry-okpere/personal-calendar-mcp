import { Module } from '@nestjs/common';
import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  controllers: [CalendarController],
  providers: [CalendarService],
  imports: [AuthModule],
})
export class CalendarModule {}
