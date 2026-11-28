package com.github.ryand6.sudokuweb.domain.game.event;

import jakarta.transaction.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Pageable;

@Repository
public interface GameEventRepository extends JpaRepository<GameEventEntity, Long> {

    Page<GameEventEntity> findByGameEntity_IdOrderBySequenceNumberDesc(Long gameId, Pageable pageable);

    @Transactional
    @Modifying
    @Query(value = """
            DELETE FROM game_events ge
            USING games g
            WHERE e.game_id = g.id
            AND g.audit_expires_at <= CURRENT_TIMESTAMP
            """, nativeQuery = true)
    void deleteExpiredEvents();

}
