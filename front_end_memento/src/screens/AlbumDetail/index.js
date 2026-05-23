import React, { useState, useCallback, useRef, useEffect } from "react";
import {
  View, FlatList, ActivityIndicator, Text, StyleSheet,
  Modal, Animated, TouchableOpacity, Alert,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { Feather } from "@expo/vector-icons";
import { colors } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import { usePhotos } from "../../hooks/usePhotos";
import { useUpdateAlbum, useDeletePhoto, useUploadPhotos } from "../../hooks/useAlbums";
import IslaCard from "./IslaCard";
import BackButton from "./BackButton";

const viewabilityConfig = { viewAreaCoveragePercentThreshold: 50 };

function PhotoOptionsSheet({ photo, albumId, onClose }) {
  const navigation = useNavigation();
  const translateY = useRef(new Animated.Value(220)).current;
  const { mutate: updateAlbum, isPending: isSettingCover } = useUpdateAlbum(albumId);
  const { mutate: deletePhoto, isPending: isDeletingPhoto } = useDeletePhoto(albumId);
  const isPending = isSettingCover || isDeletingPhoto;
  const isVideo = photo.media_type === "video";

  useEffect(() => {
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      tension: 65,
      friction: 11,
    }).start();
  }, []);

  const dismiss = (cb = onClose) => {
    Animated.timing(translateY, {
      toValue: 220,
      duration: 180,
      useNativeDriver: true,
    }).start(cb);
  };

  const handleSetCover = () => {
    updateAlbum(
      { cover_photo_url: photo.storage_url },
      { onSuccess: () => dismiss(() => { onClose(); navigation.goBack(); }) }
    );
  };

  return (
    <Modal transparent visible onRequestClose={() => dismiss()}>
      <View style={ps.root}>
        <TouchableOpacity style={ps.overlay} activeOpacity={1} onPress={() => dismiss()} />
        <Animated.View style={[ps.sheet, { transform: [{ translateY }] }]}>
          <View style={ps.handle} />
          <View style={ps.divider} />
          {!isVideo && (
            <>
              <TouchableOpacity
                style={ps.option}
                onPress={handleSetCover}
                disabled={isPending}
              >
                {isSettingCover
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <><Feather name="image" size={18} color="#fff" /><Text style={ps.optionText}>Establecer como portada</Text></>
                }
              </TouchableOpacity>
              <View style={ps.separator} />
            </>
          )}
          <TouchableOpacity
            style={ps.option}
            onPress={() => deletePhoto(
              { photoId: photo.id, storageUrl: photo.storage_url },
              { onSuccess: () => dismiss() }
            )}
            disabled={isPending}
          >
            {isDeletingPhoto
              ? <ActivityIndicator size="small" color="#e53e3e" />
              : <><Feather name="trash-2" size={18} color="#e53e3e" /><Text style={ps.deleteText}>Eliminar</Text></>
            }
          </TouchableOpacity>
          <TouchableOpacity style={[ps.option, ps.cancelOption]} onPress={() => dismiss()}>
            <Text style={ps.cancelText}>Cancelar</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  root:      { flex: 1, backgroundColor: "#000" },
  errorText: { color: "rgba(255,255,255,0.4)", fontSize: 13 },
  addBtn: {
    position: "absolute",
    top: 52,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
});

const ps = StyleSheet.create({
  root:    { flex: 1, justifyContent: "flex-end" },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.55)" },
  sheet: {
    backgroundColor: "#1c1c1e",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 36,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#3a3a3a",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 4,
  },
  divider:   { height: 1, backgroundColor: "#2a2a2a", marginBottom: 4 },
  separator: { height: 1, backgroundColor: "#2a2a2a" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 16,
  },
  optionText: { color: "#ffffff", fontSize: 15 },
  deleteText: { color: "#e53e3e", fontSize: 15 },
  cancelOption: {
    justifyContent: "center",
    borderTopWidth: 1,
    borderTopColor: "#2a2a2a",
    marginTop: 4,
  },
  cancelText: { color: "#8e8e93", fontSize: 15, textAlign: "center" },
});

export default function AlbumDetailScreen() {
  const { params } = useRoute();
  const albumId = params?.albumId;
  const { activeRole } = useAuth();
  const [activeIslaIndex, setActiveIslaIndex] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const { data, isLoading, isError, error } = usePhotos(albumId);
  const { mutate: uploadMedia, isPending: isUploading } = useUploadPhotos();

  const canAddMedia = activeRole === "owner" || activeRole === "editor";

  const onLayout = useCallback((e) => {
    setContainerHeight(e.nativeEvent.layout.height);
  }, []);

  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setActiveIslaIndex(viewableItems[0].index ?? 0);
    }
  }, []);

  const getItemLayout = useCallback((_, index) => ({
    length: containerHeight,
    offset: containerHeight * index,
    index,
  }), [containerHeight]);

  const handleAddMedia = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) {
      Alert.alert("Permiso requerido", "Necesitamos acceso a tu galería.");
      return;
    }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsMultipleSelection: true,
        quality: 1,
        exif: true,
      });
      if (result.canceled || !result.assets?.length) return;

      const MAX_SIZE = 50 * 1024 * 1024;
      const valid = result.assets.filter((a) => !a.fileSize || a.fileSize <= MAX_SIZE);
      const oversized = result.assets.length - valid.length;

      if (oversized > 0) {
        Alert.alert(
          "Archivos muy grandes",
          `${oversized} archivo(s) superan 50 MB y no se subirán.`
        );
      }
      if (valid.length > 0) {
        uploadMedia(
          { albumId, photos: valid },
          { onError: (e) => Alert.alert("Error al subir", e.message) }
        );
      }
    } catch {
      Alert.alert("Error", "No se pudo abrir la galería.");
    }
  };

  if (isLoading) {
    return (
      <View style={s.root}>
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={s.root}>
        <Text style={s.errorText}>{error?.message}</Text>
      </View>
    );
  }

  return (
    <View style={s.root} onLayout={onLayout}>
      {containerHeight > 0 && (
        <FlatList
          data={data?.islas ?? []}
          keyExtractor={(item) => item.id}
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <IslaCard
              isla={item}
              isActive={index === activeIslaIndex}
              height={containerHeight}
              onPhotoLongPress={setSelectedPhoto}
            />
          )}
          getItemLayout={getItemLayout}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          windowSize={3}
          removeClippedSubviews
        />
      )}
      <BackButton />
      {canAddMedia && (
        <TouchableOpacity
          style={s.addBtn}
          onPress={handleAddMedia}
          disabled={isUploading}
          activeOpacity={0.8}
        >
          {isUploading
            ? <ActivityIndicator size="small" color="#fff" />
            : <Feather name="plus" size={22} color="#fff" />
          }
        </TouchableOpacity>
      )}
      {selectedPhoto && (
        <PhotoOptionsSheet
          photo={selectedPhoto}
          albumId={albumId}
          onClose={() => setSelectedPhoto(null)}
        />
      )}
    </View>
  );
}
