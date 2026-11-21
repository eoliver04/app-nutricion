import AsyncStorage from "@react-native-async-storage/async-storage";
import { Directory, Paths } from "expo-file-system";
import { Platform } from "react-native";

/** Claves que usaban versiones anteriores, cuando los datos vivían en el móvil. */
const LEGACY_KEYS = [
  "nutriai.analyses.v1",
  "nutriai.mealPhotos.v1",
  "nutriai.settings.v1",
];

/**
 * Borra lo que versiones anteriores de la app dejaron en el dispositivo:
 * análisis, objetivos y fotos. Hoy todo eso vive en el servidor (y las fotos
 * ya no se guardan), así que son restos sin uso.
 */
export async function clearLegacyLocalData(): Promise<void> {
  await AsyncStorage.multiRemove(LEGACY_KEYS);
  if (Platform.OS === "web") return;
  try {
    const photos = new Directory(Paths.document, "analyses");
    if (photos.exists) photos.delete();
  } catch {
    // Sin carpeta de fotos o sin permiso: no hay nada más que limpiar.
  }
}
