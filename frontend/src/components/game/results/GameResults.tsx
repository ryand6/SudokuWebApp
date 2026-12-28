import { getLeaderboardResult } from "@/api/rest/game/query/getLeaderboardResult";
import { gamePlayerStateCacheDispatcher } from "@/state/game/player/gamePlayerStateCacheDispatcher";
import type { GamePlayers, LeaderboardResult } from "@/types/game/GameTypes"
import type { QueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { SpinnerButton } from "../../ui/custom/SpinnerButton";
import { Separator } from "../../ui/separator";
import { Button } from "../../ui/button";
import { StatusPill } from "./StatusPill";
import type { Difficulty } from "@/types/enum/Difficulty";
import type { GameMode } from "@/types/enum/GameMode";
import { wordToProperCase } from "@/utils/string/wordToProperCase";
import { PlayerCard } from "./PlayerCard";
import { LeaderboardScoreBreakdownRow } from "./LeaderboardScoreBreakdownRow";
import { StatCard } from "./StatCard";
import { computeMsDifferenceBetweenTimestamps } from "@/utils/time/timeDifference";
import { convertMillisecondsToMinuteClock } from "@/utils/time/convertMillisecondsToMinuteClock";
import { PrematureEndBanner } from "./PrematureEndBanner";
import { ReturnToLobbyAlertDialog } from "@/components/ui/custom/ReturnToLobbyAlertDialog";
import { getEpochTimeFromTimestamp } from "@/utils/time/getEpochTimeFromTimestamp";
import BasicTimer from "@/components/ui/custom/BasicTimer";
import { useGetUserRank } from "@/api/rest/leaderboards/query/useGetUserRank";
import type { GameType } from "@/types/enum/GameType";
import { useRevertInGameStatus } from "@/api/rest/game/playerstate/mutate/useRevertInGameStatus";
import { useOnContinue } from "@/api/rest/game/mutate/useOnContinue";
import { Accordion, AccordionItem, AccordionContent, AccordionTrigger } from "@/components/ui/accordion";
import { gameCacheDispatcher } from "@/state/game/gameCacheDispatcher";

export function GameResults({
    userId,
    gameId,
    lobbyId,
    difficulty,
    gameMode,
    gameType,
    players,
    gameStartsAt,
    endedPrematurely,
    gameEndedAt,
    queryClient
}: {
    userId: number,
    gameId: number,
    lobbyId: number,
    difficulty: Difficulty,
    gameMode: GameMode,
    gameType: GameType,
    players: GamePlayers,
    gameStartsAt: string | null,
    endedPrematurely: boolean,
    gameEndedAt: string | null,
    queryClient: QueryClient
}) {
    const [error, setError] = useState<string | null>(null);
    const [userRankText, setUserRankText] = useState<string>("-");
    const [isAlertOpen, setIsAlertOpen] = useState<boolean>(false);
    const [selectedUserId, setSelectedUserId] = useState<number>(userId);

    useEffect(() => {
        document.getElementById("root")?.classList.add("blur-sm");
        return () => {
            document.getElementById("root")?.classList.remove("blur-sm");
        };
    }, []);

    const { data: userRank, refetch } = useGetUserRank(selectedUserId, gameMode);
    const onContinueHandler = useOnContinue(userId);

    const useRevertInGameStatusHandler = useRevertInGameStatus();

    useEffect(() => {
        const refetchUserRank = async () => {
            await refetch();
        }
        if (players[selectedUserId].gameResult !== "PENDING") {
            refetchUserRank();
            setUserRankText(userRank ? userRank.toLocaleString() : "-");
        }
    }, [players[selectedUserId].gameResult, players[selectedUserId].leaderboardResult, userRank, selectedUserId, refetch]);

    useEffect(() => {
        if (players[selectedUserId].leaderboardResult !== undefined) return; 
        const fetchLeaderboard = async () => {
            try {
                const fetchedLeaderboard: LeaderboardResult = await getLeaderboardResult(gameId, selectedUserId);
                gameCacheDispatcher(queryClient, gameId, {
                    type: "LEADERBOARD_SCORE_CALCULATED",
                    userId: selectedUserId,
                    leaderboardResult: fetchedLeaderboard
                });
            } catch {
                setError("Error fetching leaderboard result. Please try again later.");
            }
        }
        fetchLeaderboard();
    }, [gameId, selectedUserId, players[selectedUserId].leaderboardResult, queryClient]);

    const timeTaken: string = players[selectedUserId].finishedGameTimestamp && gameStartsAt ? convertMillisecondsToMinuteClock(computeMsDifferenceBetweenTimestamps(players[selectedUserId].finishedGameTimestamp, gameStartsAt)) : "-";

    const returnToLobbyHandler = async () => {
        useRevertInGameStatusHandler.mutate(lobbyId);
    }

    const onContinue = () => {
        onContinueHandler.mutate(gameId);
    }

    const leaderboardResult: LeaderboardResult | undefined = useMemo(() => {
        return players[selectedUserId].leaderboardResult;
    }, [selectedUserId, players[selectedUserId].leaderboardResult]);

    const finalScoreUnavailableText: string = useMemo(() => {
        return players[selectedUserId].gameResult === "FORFEIT" ? "Final score not available due to player forfeit" : "Final score not available while user is still playing";
    }, [selectedUserId, players[selectedUserId].leaderboardResult]);

    const onPlayerCardClick = ((playerId: number) => {
        setSelectedUserId(playerId);
    });

    return (
        <div 
            className="flex flex-col w-full items-start overflow-y-auto font-display"
            id="game-result-modal"
        >   
            <div
                className="rounded-t-sm w-full px-5 pt-4 pb-4 text-center bg-sidebar"
            >   
                <div className="mr-3 h-auto flex justify-end">
                    {
                        gameEndedAt && 
                        <BasicTimer 
                            endTime={getEpochTimeFromTimestamp(gameEndedAt) + 60000}
                            className="font-sans text-md font-bold text-primary-foreground"
                            timerEndAction={returnToLobbyHandler}
                            unit="MINUTES"
                        />
                    }
                </div>
                
                <p
                    className="text-md tracking-widest uppercase text-sidebar-primary mb-1 font-display"
                >
                    Round complete
                </p>
                <h1
                    className="text-lg tracking-wide font-semibold text-sidebar-foreground leading-tight m-0 font-display"
                >
                    Game Results
                </h1>
                <p
                    className="text-md text-sidebar-accent mt-1.5 font-sans"
                >
                    {wordToProperCase(difficulty)} · {wordToProperCase(gameMode)}
                </p>
                
                <StatusPill result={players[userId].gameResult} />
            </div>
            {
                endedPrematurely && players[userId].gameResult === "PENDING" && <PrematureEndBanner onContinue={onContinue} />
            }
            <div className="flex flex-col gap-0 px-4 py-4 w-full">
                <p
                    className="text-sm tracking-wide uppercase text-muted-foreground mb-2 font-display"
                >
                    Players
                </p>
                <div className="grid grid-cols-2 gap-3 mb-4">
                    {
                        Object.entries(players).map(([playerId, player], index) => (
                            <PlayerCard playerId={Number(playerId)} player={player} selectedUserId={selectedUserId} key={index} onPlayerCardClick={onPlayerCardClick} />
                        ))
                    }
                </div>
                <div className="py-2">
                    <p className="">Displaying results for <span className="text-sidebar-primary font-semibold">{players[selectedUserId].name}</span></p>
                </div>
                <Separator orientation="horizontal" className="mb-4" />
                <p
                    className="text-sm tracking-wide uppercase text-muted-foreground mb-2 font-display"
                >
                    Game stats
                </p>
                {
                    gameType === "CASUAL" ? (
                        <div className="grid grid-cols-3 grid-rows-1 gap-1.5 mb-4">
                            <StatCard value={timeTaken} label="Time taken" compact={false} />
                            <StatCard value={players[selectedUserId].mistakes.toString()} label="Mistakes" compact={false} />
                            <StatCard value={players[selectedUserId].firsts.toString()} label="Firsts" compact={false} />
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 grid-rows-2 gap-1.5 mb-4">
                            <StatCard value={timeTaken} label="Time taken" compact={false} />
                            <StatCard value={players[selectedUserId].mistakes.toString()} label="Mistakes" compact={false} />
                            <StatCard value={players[selectedUserId].firsts.toString()} label="Firsts" compact={false} />
                            {
                                players[selectedUserId].gameResult !== "PENDING" ? (
                                    <StatCard value={userRankText} label="Leaderboard rank" compact={false} />
                                ) : (
                                    <div className="bg-card border-2 border-muted rounded-md px-2.5 py-2 text-center">
                                        <div>
                                            <SpinnerButton text="Waiting for game results…" />
                                        </div>
                                        <div
                                            className="text-md text-muted-foreground font-sans"
                                        >
                                            Leaderboard rank
                                        </div>
                                    </div>
                                )
                            }           
                        </div>
                    )
                }
                <Separator orientation="horizontal" className="mb-4" />
                <p
                    className="text-md tracking-wide uppercase text-muted-foreground mb-2 font-display"
                >
                    {gameType === "CASUAL" ? "Final score" : "Leaderboard score"}
                </p>

                {players[selectedUserId].finishedGame ? (
                        leaderboardResult === undefined ? (
                        error ? (
                            <div className="flex justify-center mb-4">
                                <span
                                    className="bg-destructive-light border-2 border-destructive text-secondary-foreground text-sm font-semibold 
                                                tracking-wider px-2.5 py-1 rounded-full font-display text-center"
                                >
                                    {error}
                                </span>
                            </div>
                        ) : (
                            <div className="mb-4">
                                <SpinnerButton text={gameType === "CASUAL" ? "Loading final score…" : "Loading leaderboard score…"} />
                            </div>
                        ) 
                    ) : (
                        <Accordion type="single" collapsible defaultValue={userId.toString() + gameMode}>
                            <AccordionItem value={userId.toString() + gameMode} className="flex flex-col-reverse">
                                <AccordionTrigger className="group gap-0 p-0 [&>svg]:rotate-180 [&[data-state=open]>svg]:rotate-0 relative [&>svg]:absolute [&>svg]:top-1 [&>svg]:right-2 hover:no-underline cursor-pointer">
                                    <div className="w-full pt-2 bg-sidebar rounded-b-lg border-2 border-muted overflow-hidden mb-4 group-data-[state=closed]:rounded-t-lg">
                                        <LeaderboardScoreBreakdownRow
                                            operator="★"
                                            label="Final score"
                                            value={leaderboardResult.finalScore.toLocaleString()}
                                            isFinal
                                        />
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent>
                                    <div className="rounded-t-lg border-2 border-b-0 border-muted bg-card overflow-hidden">
                                        <LeaderboardScoreBreakdownRow
                                            operator="="
                                            label="Base score"
                                            value={leaderboardResult.score.toLocaleString()}
                                        />
                                        <LeaderboardScoreBreakdownRow
                                            operator="÷"
                                            label="Cells completed"
                                            sublabel={`${leaderboardResult.cellsCompleted} cells`}
                                            value={String(leaderboardResult.cellsCompleted)}
                                            subvalue={`→ ${leaderboardResult.scoreOverCellsCompleted.toLocaleString()}`}
                                        />
                                        <LeaderboardScoreBreakdownRow
                                            operator="x"
                                            label="Completion rate"
                                            sublabel={`${leaderboardResult.normalisationRate}% of cells to fill`}
                                            value={String(leaderboardResult.normalisationRate)}
                                            subvalue={`→ ${leaderboardResult.normalisedScore.toLocaleString()}`}
                                        />
                                        <LeaderboardScoreBreakdownRow
                                            operator="x"
                                            label="Difficulty multiplier"
                                            value={`${leaderboardResult.difficultyMultiplier}×`}
                                            subvalue={`→ ${leaderboardResult.scoreTimesDifficultyMultiplier.toLocaleString()}`}
                                        />
                                        <LeaderboardScoreBreakdownRow
                                            operator="x"
                                            label="Timer multiplier"
                                            value={`${leaderboardResult.timerMultiplier}×`}
                                            subvalue={`→ ${leaderboardResult.scoreTimesTimerMultiplier.toLocaleString()}`}
                                        />
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                        
                    )
                ) : (
                        <div className="flex justify-center mb-4 w-full h-full bg-card border-2 border-muted text-muted-foreground text-sm font-semibold rounded-full">
                            <span
                                className="tracking-wider px-2.5 py-1  font-display text-center"
                            >
                                {finalScoreUnavailableText}
                            </span>
                        </div>
                )}
                <ReturnToLobbyAlertDialog open={isAlertOpen} handleContinueClick={() => returnToLobbyHandler()} setOpen={setIsAlertOpen} />
                <Button variant="destructive" className="cursor-pointer" onClick={() => setIsAlertOpen(true)}>Return to Lobby</Button>
            </div>
        </div>
    )
}