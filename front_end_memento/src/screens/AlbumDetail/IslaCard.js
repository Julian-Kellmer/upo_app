import React, { useState, useRef, useEffect, useCallback } from "react";
import { View, FlatList, StyleSheet, useWindowDimensions } from "react-native";
import MediaSlide from "./MediaSlide";
import DotsIndicator from "./DotsIndicator";

const viewabilityConfig = { viewAreaCoveragePercentThreshold: 50 };

export default function IslaCard({ isla, isActive, height, onPhotoLongPress }) {
  const { width } = useWindowDimensions();
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const flatListRef = useRef(null);

  useEffect(() => {
    if (isActive && isla.fotos.length > 0) {
      setCurrentPhotoIndex(0);
      flatListRef.current?.scrollToIndex({ index: 0, animated: false });
    }
  }, [isActive]);

  const onViewableItemsChanged = useCallback(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentPhotoIndex(viewableItems[0].index ?? 0);
    }
  }, []);

  const getItemLayout = useCallback((_, index) => ({
    length: width,
    offset: width * index,
    index,
  }), [width]);

  return (
    <View style={[styles.container, { width, height }]}>
      <FlatList
        ref={flatListRef}
        data={isla.fotos}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        decelerationRate="fast"
        showsHorizontalScrollIndicator={false}
        renderItem={({ item, index }) => (
          <MediaSlide
            photo={item}
            width={width}
            height={height}
            onLongPress={() => onPhotoLongPress?.(item)}
            isCurrentSlide={isActive && index === currentPhotoIndex}
          />
        )}
        getItemLayout={getItemLayout}
        initialScrollIndex={0}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
      />
      <DotsIndicator total={isla.fotos.length} current={currentPhotoIndex} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { overflow: "hidden" },
});
