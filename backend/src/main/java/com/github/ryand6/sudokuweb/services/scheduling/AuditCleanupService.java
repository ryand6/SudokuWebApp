package com.github.ryand6.sudokuweb.services.scheduling;

import com.github.ryand6.sudokuweb.domain.game.event.GameEventRepository;
import com.github.ryand6.sudokuweb.domain.game.event.GameEventSequenceRepository;
import jakarta.transaction.Transactional;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class AuditCleanupService {

    private final GameEventRepository gameEventRepository;
    private final GameEventSequenceRepository gameEventSequenceRepository;

    public AuditCleanupService(GameEventRepository gameEventRepository,
                               GameEventSequenceRepository gameEventSequenceRepository) {
        this.gameEventRepository = gameEventRepository;
        this.gameEventSequenceRepository = gameEventSequenceRepository;
    }

    @Scheduled(cron = "0 30 3 1 * *")
    @Transactional
    public void deleteExpiredGameAuditData() {
        gameEventRepository.deleteExpiredEvents();
        gameEventSequenceRepository.deleteExpiredSequences();
    }

}
