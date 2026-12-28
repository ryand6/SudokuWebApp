import { useDotsAnimation } from "@/hooks/global/useDotsAnimation";
import type { GameResult } from "@/types/enum/GameResult";

export function StatusPill({ result }: { result: GameResult }) {

     const dotsCount = useDotsAnimation();

    if (result === "PENDING") {
        return (
            <div 
                className="inline-flex items-center gap-2 px-4 py-1.5 
                            rounded-full mt-2.5 border border-result-pending-border bg-result-pending"
            >
                <span className="w-2 h-2 rounded-full bg-result-pending-foreground animate-pulse" />
                <span
                    className="font-display text-md font-medium tracking-wide text-result-pending-foreground"
                >
                    Waiting for results
                    <span className={dotsCount >= 1 ? "opacity-100" : "opacity-0"}>.</span>
                    <span className={dotsCount >= 2 ? "opacity-100" : "opacity-0"}>.</span>
                    <span className={dotsCount >= 3 ? "opacity-100" : "opacity-0"}>.</span>
                </span>
            </div>
        );
    }
 
    if (result === "WIN") {
        return (
            <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full 
                            mt-2.5 bg-result-win text-result-win-forefround font-display"
            >
                <span className="text-md font-medium tracking-wide">🏆 You won!</span>
            </div>
        );
    }

    if (result === "COMPLETE") {
        return (
            <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full 
                            mt-2.5 bg-result-win text-result-win-forefround font-display"
            >
                <span className="text-md font-medium tracking-wide">🏆 You completed the board!</span>
            </div>
        );
    }
 
    if (result === "DRAW") {
        return (
            <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full 
                            mt-2.5 border border-result-draw-border bg-result-draw 
                            text-result-draw-foreground font-display"
            >
                <span className="text-md font-medium tracking-wide">🤝 It's a draw!</span>
            </div>
        );
    }
 
    if (result === "LOSS") {
        return (
            <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full 
                            mt-2.5 border border-result-loss-border bg-result-loss 
                            text-result-loss-foreground font-display"
            >
                <span className="text-md font-medium tracking-wide">💢 Defeated</span>
            </div>
        );
    }

    if (result === "INCOMPLETE") {
        return (
            <div
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full 
                            mt-2.5 border border-result-loss-border bg-result-loss 
                            text-result-loss-foreground font-display"
            >
                <span className="text-md font-medium tracking-wide">💢 You failed to complete the board</span>
            </div>
        );
    }
    return <></>;
    
}
