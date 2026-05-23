import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
  Animated,
  Modal,
  Image,
  Alert,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors, shadows, radius } from "../../theme";
import { useAuth } from "../../context/AuthContext";
import { useAlbums, useDeleteAlbum, useAlbumMembers, useAddMember } from "../../hooks/useAlbums";
import { useFriends } from "../../hooks/useFriends";

const MESES = ["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"];
function formatDate(iso) {
  const d = new Date(iso);
  return `${d.getDate()} ${MESES[d.getMonth()]} ${d.getFullYear()}`;
}

// ─── Header ──────────────────────────────────────────────────────────────────
function AppHeader() {
  const { user } = useAuth();
  const navigation = useNavigation();
  const inicial = (user?.full_name || user?.username || "?")[0].toUpperCase();

  return (
    <View style={s.header}>
      <TouchableOpacity
        style={s.avatarBtn}
        onPress={() => navigation.navigate("Usuario")}
        activeOpacity={0.8}
      >
        <View style={s.avatar}>
          <Text style={s.avatarText}>{inicial}</Text>
        </View>
      </TouchableOpacity>
      <View style={s.headerActions}>
        <TouchableOpacity style={s.headerBtn}>
          <Feather name="search" size={20} color={colors.textMuted} />
        </TouchableOpacity>
        <TouchableOpacity style={s.headerBtn}>
          <Feather name="globe" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Avatar Stack ─────────────────────────────────────────────────────────────
function AvatarStack({ people = [], max = 3 }) {
  if (people.length === 0) return null;
  const shown = people.slice(0, max);
  const rest  = people.length - max;
  return (
    <View style={{ flexDirection: "row", alignItems: "center" }}>
      {shown.map((p, i) => {
        const initial = (p?.full_name || p?.username || "?")[0].toUpperCase();
        return (
          <View key={p?.id ?? i} style={[nano.avatar, i > 0 && nano.overlap]}>
            <Text style={nano.initial}>{initial}</Text>
          </View>
        );
      })}
      {rest > 0 && (
        <View style={[nano.avatar, nano.overlap, nano.more]}>
          <Text style={nano.moreText}>+{rest}</Text>
        </View>
      )}
    </View>
  );
}

// ─── Album Card ───────────────────────────────────────────────────────────────
function AlbumCard({ album, cardWidth, isShared, onLongPress }) {
  const navigation = useNavigation();
  const { setActiveRole } = useAuth();
  const imageWidth  = cardWidth - 20;
  const imageHeight = Math.floor(imageWidth * (4 / 3));

  const participants = [];
  if (album.owner) participants.push(album.owner);
  if (album.members) {
    album.members.forEach((m) => { if (m.profiles) participants.push(m.profiles); });
  }

  return (
    <TouchableOpacity
      style={[s.card, { width: cardWidth }, shadows.card]}
      onPress={() => {
        const role = isShared ? (album.my_role ?? "viewer") : "owner";
        setActiveRole(role);
        navigation.navigate("AlbumDetail", { albumId: album.id });
      }}
      onLongPress={onLongPress}
      delayLongPress={400}
      activeOpacity={0.85}
    >
      <View style={[s.imageWrap, { height: imageHeight }]}>
        {album.cover_photo_url
          ? <Image source={{ uri: album.cover_photo_url }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          : <View style={s.imagePlaceholder}>
              <Feather name="image" size={28} color="#2a2a2a" />
            </View>
        }
        {isShared && (
          <View style={s.sharedBadge}>
            <Feather name="users" size={10} color={colors.spring} />
          </View>
        )}
      </View>
      <View style={s.cardInfo}>
        <View style={s.cardRow}>
          <Text style={s.cardTitle} numberOfLines={1}>{album.title}</Text>
          <TouchableOpacity style={s.bookmarkBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Feather name="bookmark" size={13} color={colors.textMuted} />
          </TouchableOpacity>
        </View>
        <Text style={s.cardDate}>{formatDate(album.created_at)}</Text>
        <View style={s.statsRow}>
          <Feather name="image" size={11} color={colors.textMuted} />
          <Text style={s.statText}>Álbum</Text>
          {participants.length > 0 && (
            <>
              <View style={s.statDot} />
              <AvatarStack people={participants} />
            </>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ─── Album Options Sheet ──────────────────────────────────────────────────────
function AlbumOptionsSheet({ album, onClose }) {
  const navigation = useNavigation();
  const translateY = useRef(new Animated.Value(400)).current;
  const [view, setView] = useState("menu");
  const [selectedFriends, setSelectedFriends] = useState([]);

  const { mutate: deleteAlbum, isPending: deleting }    = useDeleteAlbum();
  const { data: friends = [] }                           = useFriends();
  const { data: members = [] }                           = useAlbumMembers(album.id);
  const { mutate: addMember, isPending: addingMember }   = useAddMember(album.id);

  const memberIds       = new Set(members.map((m) => m.profiles?.id).filter(Boolean));
  const availableFriends = friends.filter((f) => !memberIds.has(f.id));

  useEffect(() => {
    Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 65, friction: 11 }).start();
  }, []);

  const dismiss = (cb = onClose) => {
    Animated.timing(translateY, { toValue: 400, duration: 180, useNativeDriver: true }).start(cb);
  };

  const handleChooseCover = () => {
    dismiss(() => { onClose(); navigation.navigate("AlbumDetail", { albumId: album.id }); });
  };

  const toggleFriend = (id) =>
    setSelectedFriends((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const handleConfirmAddFriends = () => {
    selectedFriends.forEach((userId) => {
      addMember(
        { user_id: userId, role: "editor" },
        { onError: (e) => Alert.alert("Error al agregar", e.message) }
      );
    });
    dismiss();
  };

  const renderMenu = () => (
    <>
      <TouchableOpacity style={sh.option} onPress={handleChooseCover}>
        <Feather name="image" size={18} color={colors.text} />
        <Text style={sh.optionText}>Elegir portada</Text>
      </TouchableOpacity>
      <View style={sh.sep} />
      <TouchableOpacity style={sh.option} onPress={() => setView("friends")}>
        <Feather name="user-plus" size={18} color={colors.text} />
        <Text style={sh.optionText}>Agregar amigo al álbum</Text>
      </TouchableOpacity>
      <View style={sh.sep} />
      <TouchableOpacity
        style={sh.option}
        onPress={() => deleteAlbum(album.id, { onSuccess: () => dismiss() })}
        disabled={deleting}
      >
        {deleting
          ? <ActivityIndicator color={colors.danger} size="small" />
          : <><Feather name="trash-2" size={18} color={colors.danger} /><Text style={sh.deleteText}>Eliminar álbum</Text></>
        }
      </TouchableOpacity>
    </>
  );

  const renderFriends = () => (
    <>
      <View style={sh.friendsHeader}>
        <TouchableOpacity style={sh.backBtn} onPress={() => { setView("menu"); setSelectedFriends([]); }}>
          <Feather name="arrow-left" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={sh.friendsTitle}>Agregar al álbum</Text>
        <View style={{ width: 36 }} />
      </View>
      {availableFriends.length === 0 ? (
        <View style={sh.noFriends}>
          <Feather name="users" size={28} color={colors.textMuted} />
          <Text style={sh.noFriendsText}>
            {friends.length === 0 ? "No tenés amigos aún" : "Todos ya están en el álbum"}
          </Text>
        </View>
      ) : (
        <>
          <ScrollView style={{ maxHeight: 260 }} showsVerticalScrollIndicator={false}>
            {availableFriends.map((f) => {
              const activo  = selectedFriends.includes(f.id);
              const inicial = (f.full_name || f.username || "?")[0].toUpperCase();
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[sh.friendRow, activo && sh.friendRowActive]}
                  onPress={() => toggleFriend(f.id)}
                  activeOpacity={0.75}
                >
                  <View style={sh.friendAvatar}>
                    <Text style={sh.friendInicial}>{inicial}</Text>
                  </View>
                  <Text style={sh.friendName}>{f.full_name || f.username}</Text>
                  <View style={[sh.checkbox, activo && sh.checkboxActive]}>
                    {activo && <Feather name="check" size={12} color={colors.black} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
          <TouchableOpacity
            style={[sh.confirmBtn, (selectedFriends.length === 0 || addingMember) && { opacity: 0.35 }]}
            onPress={handleConfirmAddFriends}
            disabled={selectedFriends.length === 0 || addingMember}
          >
            {addingMember
              ? <ActivityIndicator size="small" color={colors.black} />
              : <Text style={sh.confirmBtnText}>
                  {selectedFriends.length > 0 ? `Agregar (${selectedFriends.length})` : "Agregar"}
                </Text>
            }
          </TouchableOpacity>
        </>
      )}
    </>
  );

  return (
    <Modal transparent visible onRequestClose={() => dismiss()}>
      <View style={sh.root}>
        <TouchableOpacity style={sh.overlay} activeOpacity={1} onPress={() => dismiss()} />
        <Animated.View style={[sh.sheet, { transform: [{ translateY }] }]}>
          <View style={sh.handle} />
          <Text style={sh.albumTitle} numberOfLines={1}>{album.title}</Text>
          <View style={sh.divider} />
          {view === "menu" ? renderMenu() : renderFriends()}
          <TouchableOpacity style={[sh.option, sh.cancelOption]} onPress={() => dismiss()}>
            <Text style={sh.cancelText}>Cancelar</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── Empty ────────────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Feather name="inbox" size={32} color={colors.textMuted} />
      </View>
      <Text style={s.emptyTitle}>No hay álbumes todavía</Text>
      <Text style={s.emptySub}>Tocá el botón + para crear tu primer álbum</Text>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function AlbunesScreen() {
  const { width }        = useWindowDimensions();
  const CARD_WIDTH       = Math.floor((width - 32 - 8) / 2);
  const [refreshing, setRefreshing]     = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState(null);
  const { data, isLoading, isError, error, refetch } = useAlbums();

  const onRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const own    = data?.own    ?? [];
  const shared = data?.shared ?? [];
  const isEmpty = own.length === 0 && shared.length === 0;

  return (
    <SafeAreaView style={s.root}>
      <AppHeader />

      {isLoading ? (
        <View style={s.centered}>
          <ActivityIndicator color={colors.spring} size="large" />
        </View>
      ) : isError ? (
        <View style={s.centered}>
          <Feather name="alert-circle" size={32} color={colors.textMuted} />
          <Text style={s.errorText}>No se pudieron cargar los álbumes</Text>
          <Text style={s.errorDetail}>{error?.message}</Text>
          <TouchableOpacity style={s.retryBtn} onPress={refetch}>
            <Text style={s.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : isEmpty ? (
        <EmptyState />
      ) : (
        <ScrollView
          contentContainerStyle={s.scroll}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.spring} />
          }
        >
          {own.length > 0 && (
            <>
              <Text style={s.sectionLabel}>Mis álbumes</Text>
              <FlatList
                data={own}
                keyExtractor={(item) => item.id}
                numColumns={2}
                scrollEnabled={false}
                columnWrapperStyle={{ gap: 8 }}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
                renderItem={({ item }) => (
                  <AlbumCard
                    album={item}
                    cardWidth={CARD_WIDTH}
                    onLongPress={() => setSelectedAlbum(item)}
                  />
                )}
                
              />
            </>
          )}

          {shared.length > 0 && (
            <>
              <Text style={[s.sectionLabel, { marginTop: 28 }]}>Compartidos conmigo</Text>
              <FlatList
                data={shared}
                keyExtractor={(item) => item.id}
                numColumns={2}
                scrollEnabled={false}
                columnWrapperStyle={{ gap: 8 }}
                ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
                renderItem={({ item }) => (
                  <AlbumCard album={item} cardWidth={CARD_WIDTH} isShared />
                )}
              />
            </>
          )}
        </ScrollView>
      )}

      {selectedAlbum && (
        <AlbumOptionsSheet album={selectedAlbum} onClose={() => setSelectedAlbum(null)} />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
  },
  avatarBtn: {},
  avatar: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.spring,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 15,
    color: colors.spring,
  },
  headerActions: { flexDirection: "row", gap: 8 },
  headerBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  errorText:   { fontFamily: "Inter_400Regular", color: colors.textMuted, fontSize: 14 },
  errorDetail: { fontFamily: "Inter_400Regular", color: colors.textMuted, fontSize: 11, textAlign: "center", paddingHorizontal: 24 },
  retryBtn: { borderWidth: 1, borderColor: colors.border, paddingHorizontal: 20, paddingVertical: 8, borderRadius: radius.md, marginTop: 4 },
  retryText: { fontFamily: "Inter_400Regular", color: colors.textSubtle, fontSize: 13 },
  scroll: { paddingHorizontal: 16, paddingBottom: 120 },
  sectionLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    color: colors.textMuted,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    marginBottom: 12,
  },

  // Card
  card: {
    backgroundColor: "rgba(38,38,38,0.85)",
    borderRadius: 22,
    overflow: "hidden",
  },
  imageWrap: {
    margin: 10,
    marginBottom: 0,
    borderRadius: 14,
    backgroundColor: "#1a1a1a",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  imagePlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  sharedBadge: {
    position: "absolute",
    top: 8,
    left: 8,
    backgroundColor: "rgba(10,10,10,0.75)",
    borderRadius: radius.full,
    padding: 5,
  },
  cardInfo: { padding: 11, paddingTop: 10, paddingBottom: 14 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardTitle: {
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 14,
    letterSpacing: -0.45,
    color: colors.text,
    flex: 1,
  },
  bookmarkBtn: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  cardDate: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: "rgba(240,240,238,0.38)",
    marginTop: 3,
  },
  statsRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 7 },
  statText: { fontFamily: "Inter_400Regular", fontSize: 11, color: colors.textMuted },
  statDot:  { width: 3, height: 3, borderRadius: 9999, backgroundColor: "rgba(255,255,255,0.2)" },

  // Empty
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, marginBottom: 80 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { fontFamily: "Urbanist_600SemiBold", fontSize: 17, color: colors.text },
  emptySub:   { fontFamily: "Inter_400Regular",     fontSize: 13, color: colors.textMuted },
});

const sh = StyleSheet.create({
  root:    { flex: 1, justifyContent: "flex-end" },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: {
    backgroundColor: "#161616",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingBottom: 40,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#3a3a3a",
    alignSelf: "center",
    marginTop: 10,
    marginBottom: 16,
  },
  albumTitle: {
    fontFamily: "Urbanist_600SemiBold",
    fontSize: 15,
    color: colors.text,
    textAlign: "center",
    marginBottom: 16,
  },
  divider:   { height: 1, backgroundColor: colors.border },
  sep:       { height: 1, backgroundColor: colors.border },
  option:    { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 16 },
  optionText:{ fontFamily: "Inter_400Regular", color: colors.text,   fontSize: 15 },
  deleteText:{ fontFamily: "Inter_400Regular", color: colors.danger, fontSize: 15 },
  cancelOption: { justifyContent: "center", borderTopWidth: 1, borderTopColor: colors.border, marginTop: 4 },
  cancelText:   { fontFamily: "Inter_400Regular", color: colors.textMuted, fontSize: 15, textAlign: "center" },
  // Friends view
  friendsHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 8 },
  backBtn:       { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  friendsTitle:  { fontFamily: "Urbanist_600SemiBold", color: colors.text, fontSize: 15 },
  noFriends:     { alignItems: "center", paddingVertical: 32, gap: 12 },
  noFriendsText: { fontFamily: "Inter_400Regular", color: colors.textMuted, fontSize: 14, textAlign: "center" },
  friendRow:     { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 4, borderRadius: radius.md, gap: 12 },
  friendRowActive: { backgroundColor: colors.spring + "10" },
  friendAvatar:  { width: 40, height: 40, borderRadius: radius.full, backgroundColor: colors.spring + "20", borderWidth: 1, borderColor: colors.spring + "50", alignItems: "center", justifyContent: "center" },
  friendInicial: { fontFamily: "Urbanist_600SemiBold", color: colors.spring, fontSize: 16 },
  friendName:    { fontFamily: "Inter_400Regular", color: colors.text, fontSize: 14, flex: 1 },
  checkbox:      { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: "#444", alignItems: "center", justifyContent: "center" },
  checkboxActive:{ backgroundColor: colors.spring, borderColor: colors.spring },
  confirmBtn:    { backgroundColor: colors.spring, paddingVertical: 14, borderRadius: radius.md, alignItems: "center", marginTop: 12, marginBottom: 4 },
  confirmBtnText:{ fontFamily: "Inter_500Medium", color: colors.black, fontSize: 14 },
});

const nano = StyleSheet.create({
  avatar:  { width: 22, height: 22, borderRadius: 11, backgroundColor: "#2a2a2a", borderWidth: 1.5, borderColor: colors.black, alignItems: "center", justifyContent: "center" },
  overlap: { marginLeft: -6 },
  initial: { fontFamily: "Urbanist_600SemiBold", fontSize: 9, color: colors.spring },
  more:    { backgroundColor: "#3a3a3a" },
  moreText:{ fontFamily: "Inter_500Medium", fontSize: 8, color: colors.textMuted },
});
