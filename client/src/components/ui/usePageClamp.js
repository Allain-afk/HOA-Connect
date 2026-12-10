import { useEffect } from "react";

// PostgREST rejects a page past the end (for example after a delete); go back to the first.
export function usePageClamp(error, page, setPage) {
  useEffect(() => {
    if (page > 1 && error?.code === "PGRST103") setPage(1);
  }, [error, page, setPage]);
}
