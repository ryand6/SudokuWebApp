import { SpinnerButton } from "@/components/ui/custom/SpinnerButton";
import { useHandleGetGameError } from "@/hooks/game/useHandleGetGameError";
import { useValidateGameId } from "@/hooks/game/useValidateGameId";
import { useGetGame } from "@/api/rest/game/query/useGetGame";
import { useGetCurrentUser } from "@/api/rest/users/query/useGetCurrentUser";
import { useNavigate, useParams } from "react-router-dom";
import type { CellCoordinates, PrivateBoardState } from "@/types/game/GameTypes";
import { useGetGamePlayerState } from "@/api/rest/game/query/useGetGamePlayerState";
import { useLeaveGame } from "@/api/rest/game/mutate/useLeaveGame";
import { useValidateGamePlayer } from "@/hooks/game/useValidateGamePlayer";
import { useHandleGameWsSubscriptions } from "@/hooks/game/useHandleGameWsSubscriptions";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { useGetGameHighlightedCells } from "@/hooks/game/useGetGameHighlightedCells";
import { resolveBoardState } from "@/utils/game/gameUtils";
import type { PlayerColour } from "@/types/enum/PlayerColour";
import { useHandleClosedGame } from "@/hooks/game/useHandleClosedGame";
import { useShowGameResults } from "@/hooks/game/useShowGameResults";
import { useWebSocketContext } from "@/context/WebSocketProvider";
import { WaitingForPlayersScreen } from "@/components/game/screens/WaitingForPlayersScreen";
import { GameCountdownScreen } from "@/components/game/screens/GameCountdownScreen";
import { useConfirmPlayerGameLoaded } from "@/hooks/game/useConfirmPlayerGameLoaded";
import { useIsMobile } from "@/hooks/global/useIsMobile";
import { GameMobileLayout } from "@/components/game/layouts/GameMobileLayout";
import { GameDesktopLayout } from "@/components/game/layouts/GameDesktopLayout";
import { isBoardNumberComplete } from "@/utils/game/boardStateUtils";
import { useVerifyCompletedBoardNumbers } from "@/hooks/game/useVerifyCompletedBoardNumbers";

export function GamePage() {
    const { gameId } = useParams();
    const gameIdNum = gameId ? Number(gameId) : NaN;
    useValidateGameId(gameIdNum);

    const [gameHighlightedCells, setGameHighlightedCells] = useState<Map<number, CellCoordinates> | undefined>(undefined);
    const [notesModeOn, setNotesModeOn] = useState<boolean>(false);
    const [showGameResultsModal, setShowGameResultsModal] = useState<boolean>(false);
    const [completedBoardNumbers, setCompletedBoardNumbers] = useState<Set<number>>(new Set());

    const { send } = useWebSocketContext();

    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const isMobile = useIsMobile();

    const {data: currentUser, isLoading: isCurrentUserLoading } = useGetCurrentUser();

    useGetGameHighlightedCells(gameIdNum, currentUser?.id, setGameHighlightedCells);

    const {data: publicGameState, isLoading: isGameLoading, isError: isGameError, error: gameError} = useGetGame(gameIdNum);

    const {data: privateGameState, isLoading: isGameStateLoading} = useGetGamePlayerState(gameIdNum, currentUser?.id);

    useVerifyCompletedBoardNumbers(privateGameState, completedBoardNumbers, setCompletedBoardNumbers);

    // Redirect to lobby if game is in a closed state (closed, aborted)
    useHandleClosedGame(publicGameState?.gameStatus, publicGameState?.lobbyId, navigate);

    useConfirmPlayerGameLoaded(publicGameState, privateGameState, currentUser, send);

    const playerFinishedGame: boolean | undefined = currentUser && publicGameState ? publicGameState.players[currentUser.id]?.finishedGame : undefined;

    useShowGameResults(playerFinishedGame, publicGameState?.endedPrematurely, setShowGameResultsModal);

    const boardState: PrivateBoardState | undefined = useMemo(() => {
        return resolveBoardState(publicGameState?.gameSettings.gameMode, publicGameState?.sharedGameState.currentSharedBoardState, privateGameState?.boardState);
    }, [publicGameState?.gameSettings.gameMode, publicGameState?.sharedGameState.currentSharedBoardState, privateGameState?.boardState]);

    const playerColours: Record<number, PlayerColour> | undefined = useMemo(() => {
        if (!publicGameState) return;
            const newObj: Record<number, PlayerColour> = {};
            publicGameState.playerIds.forEach((key) => newObj[Number(key)] = publicGameState.players[Number(key)].colour);
            return newObj;
    }, [publicGameState?.playerIds]);

    const leaveGameHandler = useLeaveGame();

    useHandleGetGameError(isGameError, gameError);

    useValidateGamePlayer(publicGameState, currentUser, leaveGameHandler.isLeaving);

    useHandleGameWsSubscriptions(gameId, currentUser?.id, currentUser?.userSettings.gameChatNotificationsEnabled, playerColours, queryClient, navigate, setGameHighlightedCells);

    if (isGameLoading || isCurrentUserLoading || isGameStateLoading) return <SpinnerButton />;
    
    if (!publicGameState || !currentUser || !privateGameState || !boardState) return null;    

    const userHighlightedCell: CellCoordinates | undefined = gameHighlightedCells?.get(currentUser.id);

    return (
        // make game page size of remaining screen minus header height and outer borders
        <div className="h-[calc(100dvh-4rem-4px)] md:h-[calc(100dvh-4rem-8px)] w-full">
            {
                publicGameState.gameStatus === "LOADING" ? (
                    <WaitingForPlayersScreen />
                ) : publicGameState.gameStatus === "COUNTDOWN" ? (
                    <GameCountdownScreen gameStartsAt={publicGameState.gameStartsAt} />
                ) : isMobile ? (
                    <GameMobileLayout
                        currentUser={currentUser}
                        publicGameState={publicGameState}
                        privateGameState={privateGameState}
                        boardState={boardState}
                        playerColours={playerColours}
                        userHighlightedCell={userHighlightedCell}
                        gameHighlightedCells={gameHighlightedCells}
                        setGameHighlightedCells={setGameHighlightedCells}
                        notesModeOn={notesModeOn}
                        setNotesModeOn={setNotesModeOn}
                        showGameResultsModal={showGameResultsModal}
                        leaveGameHandler={leaveGameHandler}
                        isMobile={true}
                        gameMode={publicGameState.gameSettings.gameMode}
                        completedBoardNumbers={completedBoardNumbers}
                        queryClient={queryClient}
                    />
                ) : (
                    <GameDesktopLayout 
                        currentUser={currentUser}
                        publicGameState={publicGameState}
                        privateGameState={privateGameState}
                        boardState={boardState}
                        playerColours={playerColours}
                        userHighlightedCell={userHighlightedCell}
                        gameHighlightedCells={gameHighlightedCells}
                        setGameHighlightedCells={setGameHighlightedCells}
                        notesModeOn={notesModeOn}
                        setNotesModeOn={setNotesModeOn}
                        showGameResultsModal={showGameResultsModal}
                        leaveGameHandler={leaveGameHandler}
                        isMobile={false}
                        gameMode={publicGameState.gameSettings.gameMode}
                        completedBoardNumbers={completedBoardNumbers}
                        queryClient={queryClient}
                    />
                )
            }            
        </div>
    )
}