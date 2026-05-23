import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Image,
  Dimensions,
  Alert,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import { useNavigation } from "@react-navigation/native";
import { colors, radius, gradients } from "../../theme";
import { useCreateAlbum, useUploadPhotos } from "../../hooks/useAlbums";
import { useFriends } from "../../hooks/useFriends";

const SCREEN_WIDTH = Dimensions.get("window").width;
const FOTO_SIZE    = (SCREEN_WIDTH - 48 - 16) / 3;

const TIPOS = [
  { id: "viaje",      label: "Viaje",       icon: "map-pin", desc: "Aventuras y destinos" },
  { id: "fiesta",     label: "Fiesta",      icon: "music",   desc: "Celebraciones y eventos" },
  { id: "casamiento", label: "Casamiento",  icon: "heart",   desc: "El gran día" },
  { id: "persona",    label: "Con alguien", icon: "user",    desc: "Momentos con esa persona" },
  { id: "otro",       label: "Otro",        icon: "edit-2",  desc: "Escribí el tipo" },
];

// ─── Botón gradiente compartido ───────────────────────────────────────────────
function GradBtn({ label, icon, onPress, disabled, loading }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.85}
      style={disabled ? { opacity: 0.35 } : undefined}
    >
      <LinearGradient
        colors={gradients.spectrum}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={s.btn}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#fff" />
        ) : (
          <>
            {icon && <Feather name={icon} size={16} color="#fff" style={{ marginRight: 8 }} />}
            <Text style={s.btnText}>{label}</Text>
          </>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

// ─── Step 1: Tipo ─────────────────────────────────────────────────────────────
function StepTipo({ onNext }) {
  const [selected, setSelected] = useState(null);
  const [otroText, setOtroText] = useState("");
  const otroRef = useRef(null);

  const handleSelect = (id) => {
    setSelected(id);
    if (id === "otro") setTimeout(() => otroRef.current?.focus(), 100);
  };

  const canAdvance = selected && (selected !== "otro" || otroText.trim());

  return (
    <ScrollView contentContainerStyle={s.stepScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Text style={s.stepTitle}>¿Qué tipo de álbum es?</Text>
      <Text style={s.stepSub}>Elegí una categoría para empezar</Text>

      <View style={s.tiposContainer}>
        {TIPOS.map((t) => {
          const activo = selected === t.id;
          return (
            <TouchableOpacity
              key={t.id}
              style={[s.tipoCard, activo && s.tipoCardActive]}
              onPress={() => handleSelect(t.id)}
              activeOpacity={0.75}
            >
              <View style={[s.tipoIconBox, activo && s.tipoIconBoxActive]}>
                <Feather name={t.icon} size={20} color={activo ? colors.spring : colors.textSubtle} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.tipoLabel, activo && s.tipoLabelActive]}>{t.label}</Text>
                <Text style={s.tipoDesc}>{t.desc}</Text>
              </View>
              {activo && <Feather name="check-circle" size={18} color={colors.spring} />}
            </TouchableOpacity>
          );
        })}
      </View>

      {selected === "otro" && (
        <TextInput
          ref={otroRef}
          style={s.otroInput}
          placeholder="Describí el tipo de álbum..."
          placeholderTextColor="rgba(240,240,238,0.25)"
          value={otroText}
          onChangeText={setOtroText}
          autoCapitalize="sentences"
        />
      )}

      <GradBtn
        label="Siguiente"
        icon={null}
        onPress={() => {
          if (!canAdvance) return;
          onNext({ tipo: selected === "otro" ? otroText.trim() : selected });
        }}
        disabled={!canAdvance}
      />
    </ScrollView>
  );
}

// ─── Step 2: Privacidad ───────────────────────────────────────────────────────
function StepPrivacidad({ onNext }) {
  const [compartido, setCompartido]   = useState(null);
  const [seleccionados, setSeleccionados] = useState([]);
  const navigation = useNavigation();
  const { data: friends = [], isLoading: friendsLoading } = useFriends();

  const toggleAmigo = (id) =>
    setSeleccionados((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);

  const canAdvance =
    compartido !== null &&
    (compartido === false || (!friendsLoading && (friends.length === 0 || seleccionados.length > 0)));

  return (
    <ScrollView contentContainerStyle={s.stepScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Text style={s.stepTitle}>¿Quién puede verlo?</Text>
      <Text style={s.stepSub}>Elegí la visibilidad del álbum</Text>

      <View style={s.visRow}>
        <TouchableOpacity
          style={[s.visCard, compartido === false && s.visCardActive]}
          onPress={() => { setCompartido(false); setSeleccionados([]); }}
          activeOpacity={0.75}
        >
          <View style={[s.visIconBox, compartido === false && s.visIconBoxActive]}>
            <Feather name="lock" size={22} color={compartido === false ? colors.spring : colors.textSubtle} />
          </View>
          <Text style={[s.visLabel, compartido === false && s.visLabelActive]}>Privado</Text>
          <Text style={s.visSub}>Solo vos</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[s.visCard, compartido === true && s.visCardActive]}
          onPress={() => setCompartido(true)}
          activeOpacity={0.75}
        >
          <View style={[s.visIconBox, compartido === true && s.visIconBoxActive]}>
            <Feather name="users" size={22} color={compartido === true ? colors.spring : colors.textSubtle} />
          </View>
          <Text style={[s.visLabel, compartido === true && s.visLabelActive]}>Compartido</Text>
          <Text style={s.visSub}>Con amigos</Text>
        </TouchableOpacity>
      </View>

      {compartido === true && (
        <View style={s.amigosSection}>
          <Text style={s.amigosTitle}>
            Invitá personas
            {seleccionados.length > 0 && <Text style={{ color: colors.spring }}> · {seleccionados.length} sel.</Text>}
          </Text>

          {friendsLoading ? (
            <ActivityIndicator color={colors.spring} style={{ marginTop: 20 }} />
          ) : friends.length === 0 ? (
            <View style={s.noFriendsBox}>
              <Feather name="users" size={30} color={colors.textMuted} />
              <Text style={s.noFriendsTitle}>No tenés amigos aún</Text>
              <Text style={s.noFriendsSub}>Compartí tu link para que alguien te agregue</Text>
              <TouchableOpacity style={s.noFriendsBtn} onPress={() => navigation.navigate("Usuario")} activeOpacity={0.75}>
                <Feather name="share-2" size={14} color={colors.spring} />
                <Text style={s.noFriendsBtnText}>Ir a compartir mi link</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={s.amigosList}>
              {friends.map((a) => {
                const activo  = seleccionados.includes(a.id);
                const inicial = (a.full_name || a.username || "?")[0].toUpperCase();
                return (
                  <TouchableOpacity
                    key={a.id}
                    style={[s.amigoRow, activo && s.amigoRowActive]}
                    onPress={() => toggleAmigo(a.id)}
                    activeOpacity={0.75}
                  >
                    <View style={s.amigoAvatar}>
                      <Text style={s.amigoInicial}>{inicial}</Text>
                    </View>
                    <Text style={s.amigoNombre}>{a.full_name || a.username}</Text>
                    <View style={[s.checkbox, activo && s.checkboxActive]}>
                      {activo && <Feather name="check" size={12} color={colors.black} />}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}

      <GradBtn
        label="Siguiente"
        onPress={() => canAdvance && onNext({ compartido, amigos: compartido ? seleccionados : [] })}
        disabled={!canAdvance}
      />
    </ScrollView>
  );
}

// ─── Step 3: Detalles ─────────────────────────────────────────────────────────
function StepDetalles({ onNext }) {
  const [nombre, setNombre]           = useState("");
  const [descripcion, setDescripcion] = useState("");
  const canAdvance = nombre.trim().length > 0;

  return (
    <ScrollView contentContainerStyle={s.stepScroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <Text style={s.stepTitle}>Ponele un nombre</Text>
      <Text style={s.stepSub}>Dale identidad a tu álbum</Text>

      <Text style={s.fieldLabel}>Nombre *</Text>
      <TextInput
        style={s.input}
        placeholder="Ej: Viaje a Mendoza 2025"
        placeholderTextColor="rgba(240,240,238,0.25)"
        value={nombre}
        onChangeText={setNombre}
        autoCapitalize="sentences"
        returnKeyType="next"
      />

      <Text style={[s.fieldLabel, { marginTop: 20 }]}>Descripción</Text>
      <TextInput
        style={[s.input, s.textarea]}
        placeholder="Contá de qué se trata..."
        placeholderTextColor="rgba(240,240,238,0.25)"
        value={descripcion}
        onChangeText={setDescripcion}
        multiline
        textAlignVertical="top"
        autoCapitalize="sentences"
      />

      <GradBtn
        label="Siguiente"
        onPress={() => canAdvance && onNext({ nombre: nombre.trim(), descripcion: descripcion.trim() })}
        disabled={!canAdvance}
      />
    </ScrollView>
  );
}

// ─── Step 4: Fotos ────────────────────────────────────────────────────────────
function StepFotos({ onNext, loading }) {
  const [fotos, setFotos] = useState([]);

  const abrirGaleria = async () => {
    const { granted } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!granted) { Alert.alert("Permiso requerido", "Necesitamos acceso a tu galería."); return; }
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images", "videos"],
        allowsMultipleSelection: true,
        quality: 1,
        exif: true,
      });
      if (!result.canceled && result.assets?.length) {
        const MAX_SIZE = 50 * 1024 * 1024;
        const valid = result.assets.filter((a) => !a.fileSize || a.fileSize <= MAX_SIZE);
        const oversized = result.assets.length - valid.length;
        if (oversized > 0) {
          Alert.alert("Archivos muy grandes", `${oversized} archivo(s) superan 50 MB y no se incluirán.`);
        }
        setFotos((prev) => {
          const uris = new Set(prev.map((f) => f.uri));
          return [...prev, ...valid.filter((a) => !uris.has(a.uri))];
        });
      }
    } catch {
      Alert.alert("Error", "No se pudieron cargar los archivos.");
    }
  };

  return (
    <ScrollView contentContainerStyle={s.stepScroll} showsVerticalScrollIndicator={false}>
      <Text style={s.stepTitle}>Agregá fotos y videos</Text>
      <Text style={s.stepSub}>
        {fotos.length === 0
          ? "Seleccioná de tu galería"
          : `${fotos.length} archivo${fotos.length !== 1 ? "s" : ""} seleccionado${fotos.length !== 1 ? "s" : ""}`}
      </Text>

      <TouchableOpacity style={s.galeriaBtn} onPress={abrirGaleria} activeOpacity={0.75}>
        <View style={s.galeriaBtnIcon}>
          <Feather name="image" size={20} color={colors.spring} />
        </View>
        <Text style={s.galeriaBtnText}>
          {fotos.length === 0 ? "Seleccionar fotos y videos" : "Agregar más"}
        </Text>
        <Feather name="chevron-right" size={16} color={colors.textMuted} />
      </TouchableOpacity>

      {fotos.length > 0 && (
        <View style={s.fotosGrid}>
          {fotos.map((item) => (
            <View key={item.uri} style={s.fotoWrapper}>
              {item.type === "video" ? (
                <View style={[s.fotoThumb, s.videoThumb]}>
                  <Feather name="play-circle" size={28} color="rgba(255,255,255,0.75)" />
                </View>
              ) : (
                <Image source={{ uri: item.uri }} style={s.fotoThumb} />
              )}
              <TouchableOpacity
                style={s.fotoRemove}
                onPress={() => setFotos((prev) => prev.filter((f) => f.uri !== item.uri))}
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              >
                <Feather name="x" size={11} color="#fff" />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      <GradBtn
        label="Crear álbum"
        icon="check"
        onPress={() => !loading && fotos.length > 0 && onNext({ fotos })}
        disabled={fotos.length === 0 || loading}
        loading={loading}
      />

      {fotos.length === 0 && !loading && (
        <TouchableOpacity onPress={() => onNext({ fotos: [] })} style={s.skipBtn}>
          <Text style={s.skipText}>Crear sin archivos por ahora</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

// ─── Shell ────────────────────────────────────────────────────────────────────
export default function CrearScreen() {
  const [step, setStep]         = useState(1);
  const [data, setData]         = useState({});
  const [submitting, setSubmitting] = useState(false);
  const navigation              = useNavigation();
  const { mutateAsync: crearAlbum } = useCreateAlbum();
  const { mutateAsync: subirFotos } = useUploadPhotos();

  const goNext = async (stepData) => {
    const newData = { ...data, ...stepData };
    setData(newData);
    if (step < 4) { setStep((s) => s + 1); return; }

    setSubmitting(true);
    try {
      const album = await crearAlbum({
        title:       newData.nombre,
        description: newData.descripcion || null,
        visibility:  newData.compartido ? "shared" : "private",
        type:        newData.tipo,
      });
      if (newData.fotos?.length > 0) {
        await subirFotos({ albumId: album.id, photos: newData.fotos });
      }
      setStep(1);
      setData({});
      navigation.navigate("Álbumes");
    } catch (e) {
      Alert.alert("Error al crear el álbum", e.stack ?? e.message ?? String(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={s.root}>
      <View style={s.header}>
        <View style={s.headerTop}>
          {step > 1 && !submitting ? (
            <TouchableOpacity onPress={() => setStep((s) => s - 1)} style={s.backBtn}>
              <Feather name="arrow-left" size={20} color={colors.textSubtle} />
            </TouchableOpacity>
          ) : (
            <View style={s.backBtn} />
          )}
          <Text style={s.headerTitle}>Nuevo álbum</Text>
          <View style={s.backBtn} />
        </View>
        <View style={s.progressBar}>
          <LinearGradient
            colors={gradients.spectrum}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[s.progressFill, { width: `${(step / 4) * 100}%` }]}
          />
        </View>
        <Text style={s.progressLabel}>Paso {step} de 4</Text>
      </View>

      {step === 1 && <StepTipo onNext={goNext} />}
      {step === 2 && <StepPrivacidad onNext={goNext} />}
      {step === 3 && <StepDetalles onNext={goNext} />}
      {step === 4 && <StepFotos onNext={goNext} loading={submitting} />}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header:    { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 16 },
  headerTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 16 },
  headerTitle: { fontFamily: "Urbanist_600SemiBold", fontSize: 18, color: colors.text },
  backBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  progressBar:  { height: 3, backgroundColor: colors.surface, borderRadius: 99, overflow: "hidden", marginBottom: 6 },
  progressFill: { height: "100%", borderRadius: 99 },
  progressLabel: { fontFamily: "Inter_400Regular", fontSize: 11, color: colors.textMuted, letterSpacing: 1 },

  stepScroll: { paddingHorizontal: 20, paddingBottom: 120 },
  stepTitle: { fontFamily: "Urbanist_600SemiBold", fontSize: 24, letterSpacing: -0.72, color: colors.text, marginBottom: 6 },
  stepSub:   { fontFamily: "Inter_400Regular",     fontSize: 13, color: colors.textMuted, marginBottom: 28 },

  // Tipos
  tiposContainer: { gap: 10 },
  tipoCard: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: 16, gap: 14,
  },
  tipoCardActive: { borderColor: colors.spring, backgroundColor: colors.spring + "08" },
  tipoIconBox:       { width: 42, height: 42, borderRadius: radius.md, backgroundColor: "#1e1e1e", alignItems: "center", justifyContent: "center" },
  tipoIconBoxActive: { backgroundColor: colors.spring + "18" },
  tipoLabel:       { fontFamily: "Inter_500Medium",  fontSize: 15, color: colors.text },
  tipoLabelActive: { color: colors.spring },
  tipoDesc:        { fontFamily: "Inter_400Regular", fontSize: 12, color: colors.textMuted, marginTop: 2 },
  otroInput: {
    marginTop: 12,
    backgroundColor: colors.gray,
    color: colors.text,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.spring,
  },

  // Visibilidad
  visRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  visCard: {
    flex: 1, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, paddingVertical: 22, alignItems: "center", gap: 8,
  },
  visCardActive: { borderColor: colors.spring, backgroundColor: colors.spring + "08" },
  visIconBox:       { width: 50, height: 50, borderRadius: radius.lg, backgroundColor: "#1e1e1e", alignItems: "center", justifyContent: "center" },
  visIconBoxActive: { backgroundColor: colors.spring + "18" },
  visLabel:       { fontFamily: "Inter_500Medium",  fontSize: 14, color: colors.text },
  visLabelActive: { color: colors.spring },
  visSub:         { fontFamily: "Inter_400Regular", fontSize: 12, color: colors.textMuted },

  // Amigos
  amigosSection: { marginTop: 24 },
  amigosTitle: { fontFamily: "Inter_500Medium", fontSize: 11, color: colors.textSubtle, letterSpacing: 1.1, textTransform: "uppercase", marginBottom: 12 },
  amigosList:  { gap: 8 },
  amigoRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, paddingHorizontal: 14, paddingVertical: 12, gap: 12,
  },
  amigoRowActive: { borderColor: colors.spring + "50", backgroundColor: colors.spring + "08" },
  amigoAvatar: { width: 38, height: 38, borderRadius: radius.full, borderWidth: 1, borderColor: colors.spring + "50", backgroundColor: colors.spring + "18", alignItems: "center", justifyContent: "center" },
  amigoInicial:{ fontFamily: "Urbanist_600SemiBold", fontSize: 15, color: colors.spring },
  amigoNombre: { fontFamily: "Inter_500Medium", flex: 1, fontSize: 14, color: colors.text },
  checkbox:      { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: "#444", alignItems: "center", justifyContent: "center" },
  checkboxActive:{ backgroundColor: colors.spring, borderColor: colors.spring },

  // No friends
  noFriendsBox:    { alignItems: "center", paddingVertical: 28, gap: 8 },
  noFriendsTitle:  { fontFamily: "Urbanist_600SemiBold", color: colors.textSubtle, fontSize: 15 },
  noFriendsSub:    { fontFamily: "Inter_400Regular", color: colors.textMuted, fontSize: 13, textAlign: "center", lineHeight: 20, paddingHorizontal: 16 },
  noFriendsBtn:    { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4, borderWidth: 1, borderColor: colors.spring + "40", paddingHorizontal: 16, paddingVertical: 10, borderRadius: radius.md },
  noFriendsBtnText:{ fontFamily: "Inter_500Medium", color: colors.spring, fontSize: 13 },

  // Detalles
  fieldLabel: { fontFamily: "Inter_500Medium", fontSize: 12, color: colors.textSubtle, letterSpacing: 0.5, marginBottom: 8 },
  input: {
    backgroundColor: colors.gray,
    color: colors.text,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.10)",
  },
  textarea: { minHeight: 100, paddingTop: 12 },

  // Fotos
  galeriaBtn: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, padding: 16, gap: 14, marginBottom: 20,
  },
  galeriaBtnIcon: { width: 42, height: 42, borderRadius: radius.md, backgroundColor: colors.spring + "18", alignItems: "center", justifyContent: "center" },
  galeriaBtnText: { fontFamily: "Inter_500Medium", flex: 1, fontSize: 15, color: colors.text },
  fotosGrid:   { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 8 },
  fotoWrapper: { width: FOTO_SIZE, height: FOTO_SIZE, borderRadius: radius.md, overflow: "hidden" },
  fotoThumb:   { width: "100%", height: "100%" },
  videoThumb: {
    backgroundColor: "#1a1a1a",
    alignItems: "center",
    justifyContent: "center",
  },
  fotoRemove:  { position: "absolute", top: 5, right: 5, width: 20, height: 20, borderRadius: 10, backgroundColor: "rgba(0,0,0,0.7)", alignItems: "center", justifyContent: "center" },
  skipBtn:  { alignItems: "center", marginTop: 16 },
  skipText: { fontFamily: "Inter_400Regular", fontSize: 13, color: colors.textMuted },

  // Shared button
  btn: { paddingVertical: 16, borderRadius: radius.md, alignItems: "center", flexDirection: "row", justifyContent: "center", marginTop: 32 },
  btnText: { fontFamily: "Inter_500Medium", color: "#fff", fontSize: 14, letterSpacing: 0.3 },
});
