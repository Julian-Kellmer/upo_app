import { useQuery } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";

const TRES_HORAS_MS = 3 * 60 * 60 * 1000;
const MAX_FOTOS_POR_ISLA = 10;

function agruparEnIslas(fotos) {
  const sorted = [...fotos].sort((a, b) => {
    if (!a.taken_at && !b.taken_at) return 0;
    if (!a.taken_at) return 1;
    if (!b.taken_at) return -1;
    return new Date(a.taken_at) - new Date(b.taken_at);
  });

  const islas = [];
  let islaActual = null;

  for (const foto of sorted) {
    const fecha = foto.taken_at ? new Date(foto.taken_at) : null;
    const enMismaIsla =
      islaActual &&
      fecha &&
      islaActual.inicio &&
      fecha.toDateString() === islaActual.inicio.toDateString() &&
      fecha - islaActual.inicio <= TRES_HORAS_MS &&
      islaActual.fotos.length < MAX_FOTOS_POR_ISLA;

    if (enMismaIsla) {
      islaActual.fotos.push(foto);
    } else {
      islaActual = { id: foto.id, fotos: [foto], inicio: fecha };
      islas.push(islaActual);
    }
  }

  return islas;
}

export function usePhotos(albumId) {
  return useQuery({
    queryKey: ["photos", albumId],
    enabled: !!albumId,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("photos")
        .select("id, storage_url, taken_at, media_type")
        .eq("album_id", albumId)
        .order("taken_at", { ascending: true, nullsFirst: false });
      if (error) throw new Error(error.message);

      const soportadas = (data ?? []).filter(
        (f) => !f.storage_url?.toLowerCase().endsWith(".heic")
      );
      return { islas: agruparEnIslas(soportadas) };
    },
  });
}
