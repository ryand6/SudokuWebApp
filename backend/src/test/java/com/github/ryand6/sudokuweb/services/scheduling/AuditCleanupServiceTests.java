package com.github.ryand6.sudokuweb.services.scheduling;

import org.junit.jupiter.api.Test;
import org.springframework.scheduling.support.CronExpression;

import java.time.ZoneId;
import java.time.ZonedDateTime;

import static org.junit.jupiter.api.Assertions.assertEquals;

public class AuditCleanupServiceTests {

    @Test
    void auditCleanupRunsAtHalfPastThreeOnFirstOfMonth() {
        CronExpression cron = CronExpression.parse("0 30 3 1 * *");

        ZonedDateTime start = ZonedDateTime.of(
                2026, 11, 28, 12, 0, 0, 0,
                ZoneId.of("Europe/London")
        );

        ZonedDateTime next = cron.next(start);

        assertEquals(
                ZonedDateTime.of(2026, 12, 1, 3, 30, 0, 0,
                        ZoneId.of("Europe/London")),
                next
        );
    }

}
