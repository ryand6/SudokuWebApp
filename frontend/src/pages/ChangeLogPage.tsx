import { useIsMobile } from "@/hooks/global/useIsMobile";
import { IconLogs } from "@tabler/icons-react";

export function ChangeLogPage() {
    const isMobile = useIsMobile();
    const iconSize = isMobile ? 18 : 36;

    return (
        <div className="flex flex-1 justify-center items-center min-h-0 w-full font-display">
            <div className="max-w-[90vw] md:max-w-[1200px] max-h-[90vh] border-border border-1 bg-card 
                                mt-5 text-foreground rounded-md shadow-md overflow-y-auto min-h-0 relative" 
            >
                <header className="flex flex-col">
                    <div className="flex w-full items-center gap-4 px-5 py-4 mb-5 bg-sidebar text-sidebar-foreground">
                        <IconLogs size={iconSize} />
                        <h1 className="text-xl font-semibold tracking-wider sm:text-3xl">
                            Change Log
                        </h1>
                    </div>
                </header>
                <div className="flex px-5">
                    <div className="flex flex-col items-center">
                        <div 
                            className="rounded-full w-14 h-14 flex items-center justify-center text-sm font-semibold bg-secondary/60 text-secondary-foreground border-2 border-secondary"
                        >
                            v0.0.2
                        </div>
                        <div className="w-0.5 flex-1 my-1 bg-secondary">

                        </div>
                    </div>
                    <div className="px-5 pb-5 flex-1">
                        <span className="font-semibold text-accent-foreground">29th November 2026</span>
                        <ul className="ml-5 list-disc text-sm">
                            <li>Added Change Log</li>
                            <li>Cell number inputs disabled when all possible correct answers for the corresponding input have been entered</li>
                            <li>Fixed desktop layout bug for private lobby page causing chat window to grow beyond intended vertical limits</li>
                            <li>Radio button for selected theme in settings is now hidden in Safari</li>
                            <li>Clicking navigation links in settings now closes settings sheet</li>
                            <li>Added alert dialogue to confirm user logout intent</li>
                            <li>Leaderboards player search now case insensitive</li>
                            <li>Fixed public lobby refresh icon display on Safari</li>
                            <li>Resized mobile modals</li>
                            <li>Minor game layout changes on mobile to increase space on screen for board</li>
                        </ul>
                    </div>
                </div>
                <div className="flex px-5">
                    <div className="flex flex-col items-center">
                        
                        <div 
                            className="rounded-full w-14 h-14 flex items-center justify-center text-sm font-semibold bg-muted/60 text-muted-foreground border-2 border-muted"
                        >
                            v0.0.1
                        </div>
                        <div className="w-0.5 flex-1 my-1 bg-muted">

                        </div>
                    </div>
                    <div className="px-5 flex-1">
                        <span className="font-semibold text-accent-foreground">13th November 2026</span>
                        <p className="text-sm">
                            Initial beta testing release.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}