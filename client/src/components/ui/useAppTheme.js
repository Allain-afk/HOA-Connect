import { useEffect } from "react";

// The class goes on <body> so portaled dialogs, menus and toasts are styled too.
export function useAppTheme() {
  useEffect(() => {
    document.body.classList.add("app-ui");
    return () => document.body.classList.remove("app-ui");
  }, []);
}
