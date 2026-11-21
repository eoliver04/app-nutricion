import { useEffect, useState } from "react";
import { AppState } from "react-native";

const startOfNextDay = (from: Date): Date =>
  new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);

/**
 * Fecha de «hoy» en la hora local del dispositivo. Se renueva a las 00:00 y
 * al volver la app a primer plano, para que el resumen diario empiece de cero
 * con el día nuevo aunque la pantalla siga abierta.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const msToMidnight = startOfNextDay(today).getTime() - Date.now();
    // +1 s de margen para caer ya dentro del día siguiente.
    const timer = setTimeout(
      () => setToday(new Date()),
      Math.max(0, msToMidnight) + 1000,
    );
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setToday(new Date());
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [today]);

  return today;
}
