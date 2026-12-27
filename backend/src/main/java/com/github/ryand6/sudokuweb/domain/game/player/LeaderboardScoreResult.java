package com.github.ryand6.sudokuweb.domain.game.player;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@AllArgsConstructor
@NoArgsConstructor
@Getter
@Builder
public class LeaderboardScoreResult {

    private Long userId;

    private LeaderboardScoreCalculation leaderboardResult;

}
