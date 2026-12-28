package com.github.ryand6.sudokuweb.services.game;

import com.github.ryand6.sudokuweb.domain.game.GameEntity;
import com.github.ryand6.sudokuweb.domain.game.GameClocks;
import com.github.ryand6.sudokuweb.domain.game.event.GameEventRequest;
import com.github.ryand6.sudokuweb.domain.game.event.GameEventSequenceEntity;
import com.github.ryand6.sudokuweb.domain.game.event.GameEventSequenceRepository;
import com.github.ryand6.sudokuweb.domain.game.player.GamePlayerEntity;
import com.github.ryand6.sudokuweb.domain.game.player.GamePlayerFactory;
import com.github.ryand6.sudokuweb.domain.game.player.GamePlayerRepository;
import com.github.ryand6.sudokuweb.domain.game.player.LeaderboardScoreCalculation;
import com.github.ryand6.sudokuweb.domain.game.player.state.GamePlayerStateEntity;
import com.github.ryand6.sudokuweb.domain.game.player.state.GamePlayerStateRepository;
import com.github.ryand6.sudokuweb.domain.game.settings.GameSettingsEntity;
import com.github.ryand6.sudokuweb.domain.lobby.LobbyEntity;
import com.github.ryand6.sudokuweb.domain.lobby.LobbyGameCreationUpdate;
import com.github.ryand6.sudokuweb.domain.lobby.LobbyRepository;
import com.github.ryand6.sudokuweb.domain.lobby.player.LobbyPlayerEntity;
import com.github.ryand6.sudokuweb.domain.puzzle.SudokuPuzzleEntity;
import com.github.ryand6.sudokuweb.domain.game.GameFactory;
import com.github.ryand6.sudokuweb.dto.entity.game.GameDto;
import com.github.ryand6.sudokuweb.dto.entity.game.GamePlayerDto;
import com.github.ryand6.sudokuweb.dto.entity.game.PrivateGamePlayerStateDto;
import com.github.ryand6.sudokuweb.enums.*;
import com.github.ryand6.sudokuweb.events.types.game.*;
import com.github.ryand6.sudokuweb.events.types.general.CancelScheduledTaskEvent;
import com.github.ryand6.sudokuweb.events.types.leaderboards.LeaderboardUpdateEvent;
import com.github.ryand6.sudokuweb.events.types.lobby.EndLobbyPlayerInGameStatusEvent;
import com.github.ryand6.sudokuweb.events.types.lobby.GameClosedLobbyUpdateEvent;
import com.github.ryand6.sudokuweb.events.types.lobby.LobbyCountdownResetEvent;
import com.github.ryand6.sudokuweb.events.types.lobby.ws.LobbyUpdatePostGameCreationWsEvent;
import com.github.ryand6.sudokuweb.exceptions.game.GameCreationInterruptedException;
import com.github.ryand6.sudokuweb.exceptions.game.GameNotFoundException;
import com.github.ryand6.sudokuweb.exceptions.game.player.GamePlayerNotFoundException;
import com.github.ryand6.sudokuweb.exceptions.game.player.PlayerNotFinishedGameException;
import com.github.ryand6.sudokuweb.exceptions.game.state.GamePlayerStateNotFoundException;
import com.github.ryand6.sudokuweb.exceptions.lobby.LobbyNotFoundException;
import com.github.ryand6.sudokuweb.mappers.Impl.game.GameEntityDtoMapper;
import com.github.ryand6.sudokuweb.mappers.Impl.game.GamePlayerEntityDtoMapper;
import com.github.ryand6.sudokuweb.mappers.Impl.game.PrivateGamePlayerStateEntityDtoMapper;
import com.github.ryand6.sudokuweb.domain.game.GameRepository;
import com.github.ryand6.sudokuweb.mappers.Impl.lobby.LobbyEntityDtoMapper;
import com.github.ryand6.sudokuweb.services.TaskSchedulerService;
import com.github.ryand6.sudokuweb.services.puzzle.SudokuPuzzleService;
import jakarta.transaction.Transactional;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class GameService {

    private final GameRepository gameRepository;
    private final SudokuPuzzleService sudokuPuzzleService;
    private final GameEntityDtoMapper gameEntityDtoMapper;
    private final GamePlayerEntityDtoMapper gamePlayerEntityDtoMapper;
    private final GamePlayerStateRepository gamePlayerStateRepository;
    private final GamePlayerRepository gamePlayerRepository;
    private final PrivateGamePlayerStateEntityDtoMapper privateGamePlayerStateEntityDtoMapper;
    private final LobbyRepository lobbyRepository;
    private final GameEventSequenceRepository gameEventSequenceRepository;
    private final ApplicationEventPublisher applicationEventPublisher;

    public GameService(GameRepository gameRepository,
                       SudokuPuzzleService sudokuPuzzleService,
                       GameEntityDtoMapper gameEntityDtoMapper,
                       GamePlayerEntityDtoMapper gamePlayerEntityDtoMapper,
                       GamePlayerStateRepository gamePlayerStateRepository,
                       GamePlayerRepository gamePlayerRepository,
                       PrivateGamePlayerStateEntityDtoMapper privateGamePlayerStateEntityDtoMapper,
                       LobbyRepository lobbyRepository,
                       GameEventSequenceRepository gameEventSequenceRepository,
                       ApplicationEventPublisher applicationEventPublisher) {
        this.gameRepository = gameRepository;
        this.sudokuPuzzleService = sudokuPuzzleService;
        this.gameEntityDtoMapper = gameEntityDtoMapper;
        this.gamePlayerEntityDtoMapper = gamePlayerEntityDtoMapper;
        this.gamePlayerStateRepository = gamePlayerStateRepository;
        this.gamePlayerRepository = gamePlayerRepository;
        this.privateGamePlayerStateEntityDtoMapper = privateGamePlayerStateEntityDtoMapper;
        this.lobbyRepository = lobbyRepository;
        this.gameEventSequenceRepository = gameEventSequenceRepository;
        this.applicationEventPublisher = applicationEventPublisher;
    }

    public GameDto getGameDtoById(Long gameId) {
        GameEntity gameEntity = gameRepository.findById(gameId).orElseThrow(() -> new GameNotFoundException("Game with ID " + gameId + " does not exist"));
        return gameEntityDtoMapper.mapToDto(gameEntity);
    }

    public GameEntity getGameById(Long gameId) {
        return gameRepository.findById(gameId).orElseThrow(() -> new GameNotFoundException("Game with ID " + gameId + " does not exist"));
    }

    public PrivateGamePlayerStateDto getGamePlayerState(Long gameId, Long userId) {
        GamePlayerStateEntity gamePlayerState = gamePlayerStateRepository.findByCompositeId(gameId, userId)
                .orElseThrow(
                        () -> new GamePlayerStateNotFoundException("Game player with game ID " + gameId + " and user ID " + userId + " does not exist")
                );
        return privateGamePlayerStateEntityDtoMapper.mapToDto(gamePlayerState);
    }

    GamePlayerEntity findGamePlayer(GameEntity game, Long userId) {
        return game.getGamePlayerEntities().stream()
                .filter(gp -> gp.getUserEntity().getId().equals(userId))
                .findFirst()
                .orElseThrow(() -> new GamePlayerNotFoundException(
                        "Game Player with Game ID " + game.getId() + " and User ID " + userId + " does not exist"
                ));
    }

    @Transactional
    public GameDto createGameIfNoneActive(Long lobbyId) {
        // Exit task if scheduler cancels it
        if (Thread.currentThread().isInterrupted()) {
            throw new GameCreationInterruptedException("Game creation task for Lobby with ID " + lobbyId + " interrupted before starting DB operation");
        }
        LobbyEntity lobby = lobbyRepository.findById(lobbyId)
                .orElseThrow(() -> new LobbyNotFoundException("Lobby with ID " + lobbyId + " does not exist"));
        if (lobby.isInGame()) {
            return null;
        }
        GameDto game = createGame(lobby);
        lobby.handleGameCreation(game.getGameId());
        applicationEventPublisher.publishEvent(
                new LobbyCountdownResetEvent(lobby.getLobbyCountdownEntity())
        );
        applicationEventPublisher.publishEvent(
                new LobbyUpdatePostGameCreationWsEvent(new LobbyGameCreationUpdate(lobbyId, game.getGameId(), true))
        );
        applicationEventPublisher.publishEvent(
                new ScheduleCountdownEvent(game.getGameId())
        );
        return game;
    }

    /* Generate a new sudokuPuzzleEntity for the current lobby and creating lobbyState records for each
    active user in the lobby for the new sudokuPuzzleEntity - Transactional applied as multiple entities are
    saved to DB */
    private GameDto createGame(LobbyEntity lobby) {
        Difficulty difficulty = lobby.getLobbySettingsEntity().getDifficulty();
        lobby.validateGameCreation();
        SudokuPuzzleEntity sudokuPuzzle = sudokuPuzzleService.generatePuzzle(difficulty);
        GameEntity newGame = GameFactory.createGame(lobby, sudokuPuzzle);
        gameRepository.saveAndFlush(newGame);
        Set<GamePlayerEntity> gamePlayers = newGame.getGamePlayerEntities();
        List<PlayerColour> colourList = newGame.getShuffledPlayerColours();
        int i = 0;
        for (LobbyPlayerEntity lobbyPlayerEntity : lobby.getLobbyPlayers()) {
            PlayerColour playerColour = colourList.get(i);
            GamePlayerEntity gamePlayer = GamePlayerFactory.createGamePlayer(newGame, lobbyPlayerEntity.getUser(), playerColour, newGame.isBoardStateShared(), newGame.getSudokuPuzzleEntity().getInitialBoardState());
            gamePlayers.add(gamePlayer);
            lobbyPlayerEntity.setLobbyStatus(LobbyStatus.INGAME);
            i++;
        }
        GameEventSequenceEntity gameEventSequence = GameEventSequenceEntity.builder()
                .gameId(newGame.getId())
                .build();
        gameEventSequenceRepository.save(gameEventSequence);
        return gameEntityDtoMapper.mapToDto(newGame);
    }

    @Transactional
    public void forceCountdownStart(Long gameId) {
        GameEntity game = gameRepository.findByIdWithLock(gameId)
                .orElseThrow(() -> new GameNotFoundException("Game with ID " + gameId + " does not exist"));
        if (game.getGameStartsAt() != null) {
            return;
        }
        boolean playersLoaded = false;
        GameClocks gameClocks = game.initGameClocks(playersLoaded);
        applicationEventPublisher.publishEvent(
                new GameFinishSchedulerUpdateEvent(gameId, game.getGameEndsAt())
        );
        applicationEventPublisher.publishEvent(
                new InitialiseGameClocksEvent(gameId, gameClocks.getGameStartsAt(), gameClocks.getGameEndsAt(), game.getGameStatus())
        );
        applicationEventPublisher.publishEvent(
                new ScheduleGameStartEvent(gameId, gameClocks.getGameStartsAt())
        );
    }

    @Transactional
    public void handlePlayerGameLoadedConfirmation(Long gameId, Long userId) {
        GameEntity game = gameRepository.findByIdWithLock(gameId)
                .orElseThrow(() -> new GameNotFoundException("Game with ID " + gameId + " does not exist"));
        GamePlayerEntity gamePlayer = findGamePlayer(game, userId);
        gamePlayer.markGameLoaded();
        if (!game.validateInitGameClocksOnLoadedPlayers()) {
            return;
        }
        boolean playersLoaded = true;
        GameClocks gameClocks = game.initGameClocks(playersLoaded);
        game.setStatusCountdown();
        applicationEventPublisher.publishEvent(
                new CancelScheduledTaskEvent(TaskSchedulerService.SCHEDULE_COUNTDOWN_TASK_NAME)
        );
        applicationEventPublisher.publishEvent(
                new GameFinishSchedulerUpdateEvent(gameId, game.getGameEndsAt())
        );
        applicationEventPublisher.publishEvent(
                new InitialiseGameClocksEvent(gameId, gameClocks.getGameStartsAt(), gameClocks.getGameEndsAt(), game.getGameStatus())
        );
        applicationEventPublisher.publishEvent(
                new ScheduleGameStartEvent(gameId, gameClocks.getGameStartsAt())
        );
    }

    @Transactional
    public void startGame(Long gameId) {
        GameEntity game = getGameById(gameId);
        game.setStatusInProgress();
        gameRepository.save(game);
        applicationEventPublisher.publishEvent(
                new GameStatusUpdateEvent(game.getId(), GameStatus.IN_PROGRESS)
        );
    }

    @Transactional
    public GameDto forfeitGamePlayer(Long gameId, Long userId) {
        GameEntity game = getGameById(gameId);
        GamePlayerEntity gamePlayer = findGamePlayer(game, userId);
        GameSettingsEntity gameSettings = game.getGameSettingsEntity();
        if (game.isAborted(gamePlayer)) {
            abortGame(game);
        }
        gamePlayer.setGameResult(GameResult.FORFEIT);
        gamePlayer.setScore(0);
        gamePlayer.setLeaderboardScore(0);
        gameRepository.save(game);
        // Send event to remove player from lobby and update membership/in memory caches
        applicationEventPublisher.publishEvent(
                new GamePlayerLeftEvent(game.getId(), game.getLobbyEntity().getId(), userId)
        );
        GameDto gameDto = gameEntityDtoMapper.mapToDto(game);
        GamePlayerDto gamePlayerDto = gamePlayerEntityDtoMapper.mapToDto(gamePlayer);
        applicationEventPublisher.publishEvent(
                new CreateGameLogEvent(gameId, userId, new GameEventRequest(GameEventType.GAME_PLAYER_FORFEIT, "player " + gamePlayerDto.getUser().getUsername() + " has forfeit and left the game"))
        );
        applicationEventPublisher.publishEvent(
                new GamePlayerForfeitEvent(gameId, gamePlayerDto)
        );
        if (game.getGameStatus() == GameStatus.ABORTED) {
            return null;
        }
        // No further validation required - casual games can be finished with one person and do not submit leaderboard data
        if (gameSettings.getGameType() == GameType.CASUAL) {
            return null;
        }
        if (game.validateGameEndedPrematurely()) {
            GamePlayerEntity lastRemainingPlayer = game.findLastRemainingPlayer();
            if (lastRemainingPlayer != null) {
                handlePlayerFinish(gameId, lastRemainingPlayer.getUserEntity().getId());

                applicationEventPublisher.publishEvent(
                        new GameEndedPrematurelyEvent(gameId)
                );
            }
        }

        // handle leaderboard entity game result update - loss + 0pts
        applicationEventPublisher.publishEvent(
                new LeaderboardUpdateEvent(gamePlayer.getGameResult(), gameSettings.getGameMode(), gamePlayer.getUserEntity().getId(), 0)
        );

        if (game.isGameFinished()) {
            finishGame(game);
        }

        return gameDto;
    }

    private void abortGame(GameEntity game) {
        game.abortGame();
        // Update membership and in memory caches
        applicationEventPublisher.publishEvent(
                new GameClosedMembershipUpdateEvent(game.getId(), game.getLobbyEntity().getId())
        );
        applicationEventPublisher.publishEvent(
                new GameClosedLobbyUpdateEvent(game.getId(), game.getLobbyEntity().getId())
        );
        applicationEventPublisher.publishEvent(
                new GameStatusUpdateEvent(game.getId(), GameStatus.ABORTED)
        );
    }

    @Transactional
    public LeaderboardScoreCalculation getPlayerLeaderboardResult(Long gameId, Long userId) {
        GameEntity gameEntity = getGameById(gameId);
        GamePlayerEntity gamePlayer = findGamePlayer(gameEntity, userId);
        if (!gamePlayer.isFinishedGame()) {
            throw new PlayerNotFinishedGameException("Unable to retrieve leaderboard score. Game not finished.");
        }
        LeaderboardScoreCalculation leaderboardScoreCalculation = gamePlayer.calculateLeaderboardScore();
        applicationEventPublisher.publishEvent(
                new PlayerLeaderboardScoreEvent(gameId, gamePlayer.getUserEntity().getId(), leaderboardScoreCalculation)
        );
        return leaderboardScoreCalculation;
    }

    @Transactional
    public void handlePlayerFinish(Long gameId, Long userId) {
        GamePlayerEntity gamePlayer = gamePlayerRepository.findByCompositeId(gameId, userId).orElseThrow(() ->
                new GamePlayerNotFoundException("Game Player with Game ID " + gameId + " and User ID " + userId + " does not exist"));
        if (gamePlayer.isFinishedGame()) {
            return;
        }
        gamePlayer.markGameFinished();
        GameEntity gameEntity = gameRepository.findByIdWithLock(gameId)
                .orElseThrow(() -> new GameNotFoundException("Game with ID " + gameId + " does not exist"));
        if (gameEntity.isPlayerFirstToFinish(gamePlayer)) {
            gameEntity.reduceEndTimeOnFirstPlayerCompletion();
            applicationEventPublisher.publishEvent(
                    new GameFinishSchedulerUpdateEvent(gameId, gameEntity.getGameEndsAt())
            );
            applicationEventPublisher.publishEvent(
                    new GameEndsAtUpdateEvent(gameId, gameEntity.getGameEndsAt())
            );
        }
        GamePlayerDto gamePlayerDto = gamePlayerEntityDtoMapper.mapToDto(gamePlayer);
        applicationEventPublisher.publishEvent(
                new PlayerFinishedGameEvent(gameId, gamePlayerDto)
        );
        if (gameEntity.getGameSettingsEntity().getGameType() == GameType.RANKED) {
            handlePlayerLeaderboardScore(gameId, gamePlayer);
        }
        if (gameEntity.isGameFinished()) {
            finishGame(gamePlayer.getGameEntity());
        }
    }

    @Transactional
    public void markAllPlayersFinished(Long gameId) {
        GameEntity gameEntity = gameRepository.findByIdWithLock(gameId)
                .orElseThrow(() -> new GameNotFoundException("Game with ID " + gameId + " does not exist"));
        List<GamePlayerEntity> players = new ArrayList<>(gameEntity.getGamePlayerEntities());
        players.forEach(gp -> {
            if (!gp.isFinishedGame()) {
                handlePlayerFinish(gameId, gp.getUserEntity().getId());
            }
        });
    }

    // Mark game as finished and send event to determine game result of each player
    private void finishGame(GameEntity game) {
        GameStatus gameStatus = game.getGameStatus();
        if (gameStatus == GameStatus.FINISHED || gameStatus == GameStatus.ABORTED || gameStatus == GameStatus.CLOSED) {
            return;
        }
        game.finishGame();
        handleGameResults(game);
        gameRepository.save(game);
        applicationEventPublisher.publishEvent(
                new ScheduleGameCloseEvent(game.getId(), game.getGameEndedAt())
        );
        applicationEventPublisher.publishEvent(
                new GameFinishedEvent(game.getId(), game.getGameEndedAt(), GameStatus.FINISHED)
        );
        closeIfNoPlayersInGame(game.getId());
    }

    @Transactional
    public void closeIfNoPlayersInGame(Long gameId) {
        GameEntity gameEntity = gameRepository.findByIdWithLock(gameId)
                .orElseThrow(() -> new GameNotFoundException("Game with ID " + gameId + " does not exist"));
        if (gameEntity.isGameClosed()) {
            closeGame(gameId);
        }
    }

    private void handlePlayerLeaderboardScore(Long gameId, GamePlayerEntity gamePlayer) {
        LeaderboardScoreCalculation leaderboardScoreCalculation = gamePlayer.calculateLeaderboardScore();
        Integer leaderboardScore = leaderboardScoreCalculation.getFinalScore();
        gamePlayer.setLeaderboardScore(leaderboardScore);
        applicationEventPublisher.publishEvent(
                new PlayerLeaderboardScoreEvent(gameId, gamePlayer.getUserEntity().getId(), leaderboardScoreCalculation)
        );
    }

    private void handleGameResults(GameEntity game) {
        Set<GamePlayerEntity> allGamePlayers = game.getGamePlayerEntities();
        Set<GamePlayerEntity> activeGamePlayers = game.getRemainingActivePlayers();
        GameSettingsEntity gameSettings = game.getGameSettingsEntity();
        if (gameSettings.getGameMode() == GameMode.TIMEATTACK) {
            boolean gameWon = game.determineTimeAttackVictory();
            GameResult gameResult = gameWon ? GameResult.WIN : GameResult.LOSS;
            for (GamePlayerEntity gamePlayer : activeGamePlayers) {
                gamePlayer.setGameResult(gameResult);
            }
        } else {
            if (allGamePlayers.size() == 1) {
                allGamePlayers.stream().findFirst().get().determineSinglePlayerResult();
            } else {
                Set<GamePlayerEntity> winners = game.determineGameWinners();
                for (GamePlayerEntity gamePlayer : activeGamePlayers) {
                    GameResult gameResult = !winners.contains(gamePlayer) ? GameResult.LOSS :
                            winners.size() == 1 ? GameResult.WIN : GameResult.DRAW;
                    gamePlayer.setGameResult(gameResult);
                }
            }
        }
        Map<Long, GameResult> gameResults = activeGamePlayers.stream()
                .collect(Collectors.toMap(
                        gamePlayer -> gamePlayer.getUserEntity().getId(),
                        GamePlayerEntity::getGameResult));

        applicationEventPublisher.publishEvent(
                new GameResultsDeterminedEvent(game.getId(), gameResults)
        );

        if (game.getGameSettingsEntity().getGameType() == GameType.RANKED) {
            for (GamePlayerEntity player : game.getGamePlayerEntities()) {
                // Forfeit loss already recorded when the player left the game
                if (player.getGameResult() == GameResult.FORFEIT) {
                    continue;
                }
                applicationEventPublisher.publishEvent(
                        new LeaderboardUpdateEvent(player.getGameResult(), gameSettings.getGameMode(), player.getUserEntity().getId(), player.getLeaderboardScore())
                );
            }
        }
    }

    // Once game is closed, it cannot be navigated back to
    @Transactional
    public void closeGame(Long gameId) {
        GameEntity game = getGameById(gameId);
        if (game.getGameStatus() == GameStatus.CLOSED) {
            return;
        }
        game.closeGame();
        // Update membership and in memory caches
        applicationEventPublisher.publishEvent(
                new GameClosedMembershipUpdateEvent(gameId, game.getLobbyEntity().getId())
        );
        applicationEventPublisher.publishEvent(
                new EndLobbyPlayerInGameStatusEvent(game.getLobbyEntity().getId())
        );
        applicationEventPublisher.publishEvent(
                new GameClosedLobbyUpdateEvent(gameId, game.getLobbyEntity().getId())
        );
        applicationEventPublisher.publishEvent(
                new GameStatusUpdateEvent(gameId, GameStatus.CLOSED)
        );
    }

    @Transactional
    public GameDto handleOnContinue(Long gameId) {
        GameEntity game = getGameById(gameId);
        game.continueInCasualMode();
        applicationEventPublisher.publishEvent(
                new CancelScheduledTaskEvent(TaskSchedulerService.FINISH_GAME_TASK_NAME + gameId)
        );
        return gameEntityDtoMapper.mapToDto(game);
    }

}
