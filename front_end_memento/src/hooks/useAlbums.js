import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../lib/supabase";
import { useAuth } from "../context/AuthContext";

function uuidv4() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

function parseExifDate(raw) {
  // EXIF format: "2025:03:15 14:32:00"
  if (!raw) return null;
  const iso = raw.replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3");
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d.toISOString();
}

// ─── Queries ────────────────────────────────────────────────────────────────

export function useAlbums() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["albums"],
    enabled: !!user,
    queryFn: async () => {
      const [{ data: own, error: ownErr }, { data: memberRows, error: memberErr }] =
        await Promise.all([
          supabase
            .from("albums")
            .select("*, members:album_members(profiles(id, username, full_name))")
            .eq("owner_id", user.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("album_members")
            .select("role, invited_at, albums(*, owner:profiles!owner_id(id, username, full_name), members:album_members(profiles(id, username, full_name)))")
            .eq("user_id", user.id),
        ]);

      if (ownErr) throw new Error(ownErr.message);
      if (memberErr) throw new Error(memberErr.message);

      const shared = (memberRows ?? []).map((m) => ({
        ...m.albums,
        my_role: m.role,
        invited_at: m.invited_at,
      }));

      return { own: own ?? [], shared };
    },
  });
}

export function useAlbum(id) {
  return useQuery({
    queryKey: ["albums", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("albums")
        .select("*, profiles!owner_id(*)")
        .eq("id", id)
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
  });
}

export function useAlbumMembers(albumId) {
  return useQuery({
    queryKey: ["albums", albumId, "members"],
    enabled: !!albumId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("album_members")
        .select("role, invited_at, profiles(*)")
        .eq("album_id", albumId);
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
}

export function useAlbumPhotos(albumId) {
  return useQuery({
    queryKey: ["albums", albumId, "photos"],
    enabled: !!albumId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("photos")
        .select("*")
        .eq("album_id", albumId)
        .order("taken_at", { ascending: false, nullsFirst: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    },
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export function useCreateAlbum() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => {
      const { data, error } = await supabase
        .from("albums")
        .insert({ ...body, owner_id: user.id })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["albums"] }),
  });
}

export function useUpdateAlbum(id) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => {
      const { data, error } = await supabase
        .from("albums")
        .update(body)
        .eq("id", id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["albums"] });
      qc.invalidateQueries({ queryKey: ["albums", id] });
    },
  });
}

export function useDeleteAlbum() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase.from("albums").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["albums"] }),
  });
}

export function useAddMember(albumId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body) => {
      const { data, error } = await supabase
        .from("album_members")
        .insert({ album_id: albumId, ...body })
        .select("role, invited_at, profiles(*)")
        .single();
      if (error) throw new Error(error.message);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["albums", albumId, "members"] }),
  });
}

export function useRemoveMember(albumId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId) => {
      const { error } = await supabase
        .from("album_members")
        .delete()
        .eq("album_id", albumId)
        .eq("user_id", userId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["albums", albumId, "members"] }),
  });
}

export function useDeletePhoto(albumId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ photoId, storageUrl }) => {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      const WORKER_URL = process.env.EXPO_PUBLIC_WORKER_URL;
      const R2_BASE = process.env.EXPO_PUBLIC_R2_PUBLIC_URL;

      if (token && WORKER_URL && R2_BASE && storageUrl?.startsWith(R2_BASE)) {
        const key = storageUrl.replace(`${R2_BASE}/`, '');
        await fetch(`${WORKER_URL}/delete`, {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ key }),
        });
      }

      const { error } = await supabase.from('photos').delete().eq('id', photoId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['photos', albumId] });
    },
  });
}

export function useUploadPhotos() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ albumId, photos }) => {
      const MAX_SIZE = 50 * 1024 * 1024;
      const results = [];

      const { data: { session } } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new Error('No hay sesión activa.');

      const WORKER_URL = process.env.EXPO_PUBLIC_WORKER_URL;
      if (!WORKER_URL) throw new Error('WORKER_URL no configurada.');

      for (const photo of photos) {
        if (photo.fileSize && photo.fileSize > MAX_SIZE) {
          throw new Error('Un archivo supera el límite de 50 MB.');
        }

        const ext = (photo.uri.split('.').pop() ?? 'jpg').split('?')[0].toLowerCase();
        const mimeType = photo.mimeType ?? `image/${ext}`;
        const media_type = mimeType.startsWith('video/') ? 'video' : 'photo';
        const storagePath = `albums/${albumId}/${uuidv4()}.${ext}`;

        const arrayBuffer = await fetch(photo.uri).then((r) => r.arrayBuffer());

        const res = await fetch(`${WORKER_URL}/upload`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': mimeType,
            'X-File-Path': storagePath,
          },
          body: arrayBuffer,
        });
        if (!res.ok) throw new Error(`Error al subir el archivo: ${res.status}`);
        let uploadJson;
        try {
          uploadJson = await res.json();
        } catch {
          throw new Error('Respuesta inesperada del servidor al subir el archivo.');
        }
        const publicUrl = uploadJson?.url;
        if (!publicUrl) throw new Error('El servidor no devolvió una URL válida.');

        const taken_at =
          media_type === 'photo' ? parseExifDate(photo.exif?.DateTimeOriginal) : null;

        const { data, error: dbErr } = await supabase
          .from('photos')
          .insert({
            album_id: albumId,
            uploader_id: user.id,
            storage_url: publicUrl,
            thumbnail_url: publicUrl,
            media_type,
            ...(taken_at ? { taken_at } : {}),
          })
          .select()
          .single();
        if (dbErr) throw new Error(dbErr.message);
        results.push(data);
      }
      return results;
    },
    onSuccess: (_, { albumId }) => {
      qc.invalidateQueries({ queryKey: ['albums', albumId, 'photos'] });
      qc.invalidateQueries({ queryKey: ['photos', albumId] });
    },
  });
}
