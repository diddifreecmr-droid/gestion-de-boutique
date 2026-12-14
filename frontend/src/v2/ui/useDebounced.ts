import { useEffect, useState } from "react";

/** Valeur stabilisée `delay` ms après la dernière frappe (recherche pendant la frappe). */
export function useDebounced(value: string, delay: number): string {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(value);
    }, delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);
  return settled;
}
