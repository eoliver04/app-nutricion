import { router } from "expo-router";
import { useState } from "react";

import {
  pickFoodPhoto,
  takeFoodPhoto,
} from "@/features/nutrition/image-picker";
import { showAlert } from "@/components/ui/show-alert";
import type { NutritionImage } from "@/features/nutrition/types";

function goToAnalysis(image: NutritionImage) {
  router.push({
    pathname: "/analysis",
    params: {
      imageUri: image.uri,
      imageName: image.fileName ?? undefined,
      imageType: image.mimeType ?? undefined,
      // Cambia en cada petición para que la pantalla de análisis
      // vuelva a analizar aunque la URI se repita.
      requestId: String(Date.now()),
    },
  });
}

/** Acción «Escanear plato»: abre cámara o galería y lleva a la pantalla de análisis. */
export function useScan() {
  const [isPreparing, setIsPreparing] = useState(false);

  const run = async (
    pick: () => Promise<NutritionImage | null>,
    errorTitle: string,
    errorMessage: string,
  ) => {
    if (isPreparing) return;
    setIsPreparing(true);
    try {
      const image = await pick();
      if (image) goToAnalysis(image);
    } catch {
      showAlert(errorTitle, errorMessage);
    } finally {
      setIsPreparing(false);
    }
  };

  return {
    isPreparing,
    scanWithCamera: () =>
      run(
        takeFoodPhoto,
        "No se pudo abrir la cámara",
        "Inténtalo de nuevo en unos segundos.",
      ),
    scanFromGallery: () =>
      run(
        pickFoodPhoto,
        "No se pudo abrir la galería",
        "Comprueba los permisos e inténtalo de nuevo.",
      ),
  };
}
