import { useEffect } from "react";

// Sets the browser tab title, e.g. "My appointments | MedicHealth".
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | MedicHealth` : "MedicHealth";
  }, [title]);
}
