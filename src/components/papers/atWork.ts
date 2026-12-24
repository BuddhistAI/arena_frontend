import type { TaskRun } from "../../types/papers";

export const atWork = (run?: TaskRun | null) => run?.status === "queued" || run?.status === "running";
