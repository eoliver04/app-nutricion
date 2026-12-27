import { Alert, Platform, type AlertButton } from "react-native";

/**
 * `Alert.alert` que también funciona en web. En react-native-web `Alert.alert`
 * no hace nada, así que allí se usan los diálogos del navegador: `confirm`
 * cuando hay que elegir (cancelar / aceptar) y `alert` para un aviso simple.
 */
export function showAlert(
  title: string,
  message?: string,
  buttons?: AlertButton[],
): void {
  if (Platform.OS !== "web") {
    Alert.alert(title, message, buttons);
    return;
  }

  const text = message ? `${title}\n\n${message}` : title;
  const cancel = buttons?.find((button) => button.style === "cancel");
  const actions = buttons?.filter((button) => button !== cancel) ?? [];

  if (cancel && actions.length > 0) {
    const accepted = globalThis.confirm?.(text) ?? false;
    (accepted ? actions[0] : cancel)?.onPress?.();
    return;
  }

  globalThis.alert?.(text);
  (actions[0] ?? cancel)?.onPress?.();
}
