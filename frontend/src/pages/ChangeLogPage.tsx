export function ChangeLogPage() {
    return (
        <div className="flex flex-1 justify-center items-center min-h-0 w-full font-display">
            <div className="w-full md:max-w-[1200px] md:max-h-[90vh] border-border md:border-1 md:bg-card 
                                md:mt-5 pt-5 md:mb-5 text-foreground md:rounded-md shadow-md overflow-y-auto min-h-0 relative" 
            >
                <div className="flex px-5">
                    <div className="flex flex-col items-center">
                        <div 
                            className="rounded-full w-14 h-14 flex items-center justify-center text-sm font-display font-semibold bg-card text-muted-foreground border-2 border-muted"
                        >
                            v0.0.2
                        </div>
                        <div className="w-0.5 flex-1 my-1 bg-muted">

                        </div>
                    </div>
                    <div className="px-5 pb-5 flex-1">
                        <span className="font-semibold">26th November 2026</span>
                        <ul className="ml-5 list-disc">
                            <li>Cell number inputs disabled when all corresponding cells for that input have been correctly answered.</li>
                            <li>x</li>
                            <li>x</li>
                            <li>x</li>
                            <li>x</li>
                        </ul>
                    </div>
                </div>
                <div className="flex px-5">
                    <div className="flex flex-col items-center">
                        
                        <div 
                            className="rounded-full w-14 h-14 flex items-center justify-center text-sm font-display font-semibold bg-card text-muted-foreground border-2 border-muted"
                        >
                            v0.0.1
                        </div>
                        <div className="w-0.5 flex-1 my-1 bg-muted">

                        </div>
                    </div>
                    <div className="px-5 flex-1">
                        <span className="font-semibold">13th November 2026</span>
                        <p>
                            Initial beta testing release.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    )
}