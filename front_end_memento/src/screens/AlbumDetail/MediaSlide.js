import React, { useState, useEffect } from "react";
import { Image, StyleSheet, Pressable } from "react-native";
import { Video, ResizeMode } from "expo-av";

export default function MediaSlide({ photo, width, height, onLongPress, isCurrentSlide }) {
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (!isCurrentSlide) setIsPaused(false);
  }, [isCurrentSlide]);

  if (photo.media_type === "video") {
    return (
      <Pressable
        onPress={() => setIsPaused((p) => !p)}
        onLongPress={onLongPress}
        delayLongPress={400}
      >
        <Video
          source={{ uri: photo.storage_url }}
          style={[styles.media, { width, height }]}
          resizeMode={ResizeMode.COVER}
          shouldPlay={isCurrentSlide && !isPaused}
          isLooping
          volume={1.0}
          isMuted={false}
        />
      </Pressable>
    );
  }

  return (
    <Pressable onLongPress={onLongPress} delayLongPress={400}>
      <Image
        source={{ uri: photo.storage_url }}
        style={[styles.media, { width, height }]}
        resizeMode="cover"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  media: {},
});
