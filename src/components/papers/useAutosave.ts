import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { ArenaRequestError } from "../../api/arenaRequest";
import type { Flush } from "./TextEditor";

const PAUSE = 1000;
const RETRY = 5000;

/** Saves work while a person does it: one save after the other, each with the
 *  latest work. `send` gives null when there is nothing to save. A page that is
 *  older than what is saved stops, since its work would replace newer work. */
export function useAutosave(send: () => Promise<unknown> | null, flush: RefObject<Flush | null>) {
  const [state, setState] = useState<"" | "waiting" | "saving" | "saved">("");
  const [error, setError] = useState<Error | null>(null);
  const latest = useRef(send);
  const timer = useRef(0);
  const changes = useRef(0);
  const outdated = useRef(false);
  const queue = useRef<Promise<boolean>>(Promise.resolve(true));
  useEffect(() => { latest.current = send; });

  const push = useCallback(() => {
    window.clearTimeout(timer.current);
    queue.current = queue.current.then(async () => {
      if (outdated.current) return false;
      const before = changes.current;
      const request = latest.current();
      if (!request) { setState((now) => now === "waiting" ? "" : now); return true; }
      setState("saving");
      try {
        await request;
        setError(null);
        setState(changes.current === before ? "saved" : "waiting");
        return true;
      } catch (problem) {
        outdated.current = problem instanceof ArenaRequestError && problem.status === 409;
        setError(problem as Error);
        setState("waiting");
        if (!(problem instanceof ArenaRequestError)) timer.current = window.setTimeout(() => void push(), RETRY);
        return false;
      }
    });
    return queue.current;
  }, []);

  const touch = useCallback(() => {
    changes.current += 1;
    setState("waiting");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void push(), PAUSE);
  }, [push]);

  useEffect(() => {
    flush.current = push;
    const hidden = () => { if (document.visibilityState === "hidden") void push(); };
    document.addEventListener("visibilitychange", hidden);
    return () => { flush.current = null; document.removeEventListener("visibilitychange", hidden); void push(); };
  }, [flush, push]);
  const unsaved = state === "waiting" || state === "saving";
  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  return { state, error, touch, push, outdated: error instanceof ArenaRequestError && error.status === 409 };
}
