import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  Image,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import {
  Sparkles,
  BookOpen,
  Bell,
  FileText,
  Plus,
  Trash2,
  Check,
  Star,
  Camera,
  X,
  ChevronRight,
  Hash,
  Heart,
  Tag,
  Flame,
  Award,
  Zap,
  CheckCircle2,
  Smile,
  ShieldCheck
} from "lucide-react-native";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getSetting, setSetting } from "@/db/database";
import PrimaryButton from "@/components/PrimaryButton";

type SectionTab = "charms" | "numbers" | "reminders" | "books" | "notes";

interface LuckyCharm {
  id: string;
  name: string;
  symbolEmoji: string;
  meaning: string;
  isActive: boolean;
  photoUri: string | null;
  createdAt: string;
}

interface LuckyBook {
  id: string;
  title: string;
  author: string;
  keyTakeaway: string;
  rating: number; // 1-5
  createdAt: string;
}

interface LuckyReminder {
  id: string;
  text: string;
  category: "ritual" | "preparation" | "mindset";
  isCompleted: boolean;
  createdAt: string;
}

interface LuckyData {
  charms: LuckyCharm[];
  books: LuckyBook[];
  reminders: LuckyReminder[];
  luckyNumbers: string[];
  generalNotes: string;
}

const STORAGE_KEY = "my_lucky_symbols_data_v2";

const DEFAULT_CHARMS: LuckyCharm[] = [
  {
    id: "charm_troll",
    name: "Lucky Neon Troll Doll",
    symbolEmoji: "🧝",
    meaning: "The #1 classic bingo mascot! Rub the wild neon hair for coverall jackpot vibes.",
    isActive: true,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_dauber",
    name: "Golden Lucky Dauber",
    symbolEmoji: "🦩",
    meaning: "Signature glitter dauber that spots winning numbers before the caller finishes speaking.",
    isActive: true,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_clover",
    name: "Four-Leaf Clover",
    symbolEmoji: "🍀",
    meaning: "Traditional symbol for quadruple payouts, corner stamps, and early line calls.",
    isActive: true,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_horseshoe",
    name: "Golden Horseshoe",
    symbolEmoji: "🐎",
    meaning: "Face-up horseshoe positioned to catch every descending bingo ball from the cage.",
    isActive: false,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_twobill",
    name: "Lucky $2 Bill & Silver Coin",
    symbolEmoji: "🪙",
    meaning: "Tucked flat beneath your master pack to attract cash payouts and coverall jackpots.",
    isActive: true,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_elephant",
    name: "Elephant with Trunk Up",
    symbolEmoji: "🐘",
    meaning: "Pointed directly at the caller board to shower lucky energy onto your paper cards.",
    isActive: false,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_cat",
    name: "Maneki-Neko (Lucky Cat)",
    symbolEmoji: "🐱",
    meaning: "Waving right paw summoning double-line wins and big tournament payouts.",
    isActive: false,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_ladybug",
    name: "Lucky Ladybug",
    symbolEmoji: "🐞",
    meaning: "Lands softly on the hardest center squares to complete your X-pattern.",
    isActive: false,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_dice",
    name: "Granville Lucky Dice",
    symbolEmoji: "🎲",
    meaning: "Balances high and low numbers to stay aligned with mathematical probability.",
    isActive: false,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_cushion",
    name: "Lucky Winning Seat Cushion",
    symbolEmoji: "🪑",
    meaning: "Guards your favorite winning table by the speaker where callers are heard loudest.",
    isActive: false,
    photoUri: null,
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_BOOKS: LuckyBook[] = [
  {
    id: "book_1",
    title: "Granville's Mathematical Bingo Strategy",
    author: "Joseph E. Granville",
    keyTakeaway: "Balance high/low (1-37 vs 38-75) and odd/even cards to maximize probability.",
    rating: 5,
    createdAt: new Date().toISOString()
  },
  {
    id: "book_2",
    title: "Tippett's Law of Random Numbers",
    author: "L.H.C. Tippett",
    keyTakeaway: "In longer coverall/blackout games, called numbers cluster toward the median (38).",
    rating: 5,
    createdAt: new Date().toISOString()
  },
  {
    id: "book_3",
    title: "The 50% Win Vault Rule",
    author: "Lucky AI Bankroll Principle",
    keyTakeaway: "Whenever you score a jackpot, tuck 50% into savings immediately before buying more cards.",
    rating: 5,
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_REMINDERS: LuckyReminder[] = [
  {
    id: "rem_1",
    text: "Rub lucky troll doll hair before the first ball is drawn",
    category: "ritual",
    isCompleted: true,
    createdAt: new Date().toISOString()
  },
  {
    id: "rem_2",
    text: "Place lucky $2 bill flat under the master paper pack",
    category: "ritual",
    isCompleted: true,
    createdAt: new Date().toISOString()
  },
  {
    id: "rem_3",
    text: "Line up lucky daubers in winning color order",
    category: "preparation",
    isCompleted: true,
    createdAt: new Date().toISOString()
  },
  {
    id: "rem_4",
    text: "Arrive 20 minutes early to claim your favorite lucky table",
    category: "preparation",
    isCompleted: false,
    createdAt: new Date().toISOString()
  },
  {
    id: "rem_5",
    text: "Take 3 deep calm breaths before the Coverall jackpot starts",
    category: "mindset",
    isCompleted: false,
    createdAt: new Date().toISOString()
  }
];

const BINGO_CALL_NICKNAMES: Record<string, string> = {
  "B-1": "Kelly's Eye",
  "B-7": "Lucky Seven",
  "B-11": "Legs Eleven",
  "I-22": "Two Little Ducks",
  "I-26": "Bed & Breakfast",
  "N-38": "Christmas Cake",
  "N-44": "Droopy Drawers",
  "G-55": "Snakes Alive",
  "G-59": "Brighton Line",
  "O-66": "Clickety Click",
  "O-77": "Sunset Strip"
};

export default function MyLuckySymbolScreen() {
  const palette = useSettingsStore((s) => s.palette);

  const [activeTab, setActiveTab] = useState<SectionTab>("charms");
  const [data, setData] = useState<LuckyData>({
    charms: DEFAULT_CHARMS,
    books: DEFAULT_BOOKS,
    reminders: DEFAULT_REMINDERS,
    luckyNumbers: ["B-7", "I-22", "N-38", "G-55", "O-77"],
    generalNotes: "Seat 14 near the side speaker has brought 3 consecutive line wins. Caller Dave always calls B-7 early!"
  });

  const [luckyKarma, setLuckyKarma] = useState(100);
  const [rubEmpowered, setRubEmpowered] = useState(false);

  const [notesDraft, setNotesDraft] = useState(data.generalNotes);
  const [numberLetter, setNumberLetter] = useState("B");
  const [numberValue, setNumberValue] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"charm" | "book" | "reminder" | "number" | null>(null);

  // Modal Form States
  const [charmName, setCharmName] = useState("");
  const [charmEmoji, setCharmEmoji] = useState("🧝");
  const [charmMeaning, setCharmMeaning] = useState("");
  const [charmPhoto, setCharmPhoto] = useState<string | null>(null);

  const [bookTitle, setBookTitle] = useState("");
  const [bookAuthor, setBookAuthor] = useState("");
  const [bookTakeaway, setBookTakeaway] = useState("");
  const [bookRating, setBookRating] = useState(5);

  const [reminderText, setReminderText] = useState("");
  const [reminderCategory, setReminderCategory] = useState<"ritual" | "preparation" | "mindset">("ritual");

  // Load saved data
  useEffect(() => {
    (async () => {
      try {
        const saved = await getSetting<LuckyData>(STORAGE_KEY);
        if (saved && typeof saved === "object") {
          setData({
            charms: Array.isArray(saved.charms) && saved.charms.length > 0 ? saved.charms : DEFAULT_CHARMS,
            books: Array.isArray(saved.books) && saved.books.length > 0 ? saved.books : DEFAULT_BOOKS,
            reminders: Array.isArray(saved.reminders) && saved.reminders.length > 0 ? saved.reminders : DEFAULT_REMINDERS,
            luckyNumbers: Array.isArray(saved.luckyNumbers) && saved.luckyNumbers.length > 0 ? saved.luckyNumbers : ["B-7", "I-22", "N-38", "G-55", "O-77"],
            generalNotes: typeof saved.generalNotes === "string" ? saved.generalNotes : "Seat 14 near the side speaker has brought 3 consecutive line wins."
          });
          setNotesDraft(typeof saved.generalNotes === "string" ? saved.generalNotes : "");
        }
      } catch {
        // fallback
      }
    })();
  }, []);

  const persistData = async (updated: LuckyData) => {
    setData(updated);
    try {
      await setSetting(STORAGE_KEY, updated);
    } catch {
      // ignore
    }
  };

  // Primary Equipped Charm
  const primaryCharm = useMemo(() => {
    return data.charms.find((c) => c.isActive) || data.charms[0];
  }, [data.charms]);

  const activeCharmsCount = useMemo(() => data.charms.filter((c) => c.isActive).length, [data.charms]);

  // Rub Charm for Luck Interactive Action
  const handleRubForLuck = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setLuckyKarma((k) => k + 20);
    setRubEmpowered(true);
    setTimeout(() => setRubEmpowered(false), 3000);
  };

  // Charm Handlers
  const handleToggleCharm = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updatedCharms = data.charms.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c));
    persistData({ ...data, charms: updatedCharms });
  };

  const handleDeleteCharm = (id: string) => {
    Alert.alert("Delete Lucky Charm?", "Are you sure you want to remove this talisman?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const updatedCharms = data.charms.filter((c) => c.id !== id);
          persistData({ ...data, charms: updatedCharms });
        }
      }
    ]);
  };

  const handleAddCharm = () => {
    if (!charmName.trim()) {
      Alert.alert("Missing Name", "Please enter a name for your talisman or mascot.");
      return;
    }
    const newCharm: LuckyCharm = {
      id: `charm_${Date.now().toString(36)}`,
      name: charmName.trim(),
      symbolEmoji: charmEmoji,
      meaning: charmMeaning.trim(),
      isActive: true,
      photoUri: charmPhoto,
      createdAt: new Date().toISOString()
    };
    persistData({ ...data, charms: [newCharm, ...data.charms] });
    setCharmName("");
    setCharmMeaning("");
    setCharmPhoto(null);
    setIsModalOpen(false);
  };

  // Reminder / Ritual Handlers
  const handleToggleReminder = (id: string) => {
    Haptics.selectionAsync();
    const updated = data.reminders.map((r) => (r.id === id ? { ...r, isCompleted: !r.isCompleted } : r));
    persistData({ ...data, reminders: updated });
  };

  const handleAddReminder = () => {
    if (!reminderText.trim()) return;
    const newRem: LuckyReminder = {
      id: `rem_${Date.now().toString(36)}`,
      text: reminderText.trim(),
      category: reminderCategory,
      isCompleted: false,
      createdAt: new Date().toISOString()
    };
    persistData({ ...data, reminders: [...data.reminders, newRem] });
    setReminderText("");
    setIsModalOpen(false);
  };

  const handleDeleteReminder = (id: string) => {
    const updated = data.reminders.filter((r) => r.id !== id);
    persistData({ ...data, reminders: updated });
  };

  // Lucky Number Handlers
  const handleAddLuckyNumber = () => {
    const cleanVal = numberValue.trim();
    if (!cleanVal) return;
    const formatted = `${numberLetter}-${cleanVal}`;
    if (!data.luckyNumbers.includes(formatted)) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      persistData({ ...data, luckyNumbers: [...data.luckyNumbers, formatted] });
    }
    setNumberValue("");
    setIsModalOpen(false);
  };

  const handleRemoveLuckyNumber = (num: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    persistData({ ...data, luckyNumbers: data.luckyNumbers.filter((n) => n !== num) });
  };

  // Notes Handler
  const handleSaveNotes = () => {
    persistData({ ...data, generalNotes: notesDraft.trim() });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Saved!", "Your lucky notes and hall omens have been saved.");
  };

  // Photo Picker
  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Please grant photo library access to attach a picture of your talisman.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true
    });
    if (!res.canceled && res.assets.length > 0) {
      setCharmPhoto(res.assets[0].uri);
    }
  };

  // Ball Color determination
  const getBallColor = (call: string) => {
    const letter = call.split("-")[0]?.toUpperCase() || "B";
    switch (letter) {
      case "B":
        return "#2563EB"; // Blue
      case "I":
        return "#DC2626"; // Red
      case "N":
        return "#D97706"; // Amber / Gold
      case "G":
        return "#16A34A"; // Green
      case "O":
        return "#EA580C"; // Deep Orange
      default:
        return palette.accent;
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      {/* Top Header */}
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: 20,
          paddingTop: 8,
          paddingBottom: 12
        }}
      >
        <View style={{ gap: 2 }}>
          <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
            Lucky <Text style={{ color: "#FFB800" }}>Symbols</Text> & <Text style={{ color: palette.accent }}>Objects</Text>
          </Text>
          <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
            Bingo mascots, trolls, lucky daubers & ritual checklists
          </Text>
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            backgroundColor: "rgba(255, 184, 0, 0.15)",
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 14,
            borderWidth: 1,
            borderColor: "rgba(255, 184, 0, 0.4)"
          }}
        >
          <Sparkles size={14} color="#FFB800" />
          <Text style={{ color: "#FFB800", fontFamily: "Inter_700Bold", fontSize: 12 }}>
            {activeCharmsCount} Equipped
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, gap: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* HERO TALISMAN ALTAR ("EQUIPPED FOR TONIGHT'S GAME") */}
        {primaryCharm && (
          <View
            style={{
              backgroundColor: palette.surface,
              borderRadius: 22,
              padding: 18,
              borderWidth: 1.5,
              borderColor: palette.accent,
              shadowColor: palette.accent,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.25,
              shadowRadius: 10,
              gap: 14
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Flame size={16} color="#FFB800" />
                <Text style={{ fontFamily: "Inter_700Bold", fontSize: 12, color: "#FFB800", letterSpacing: 0.5 }}>
                  PRIMARY ACTIVE TALISMAN
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: "rgba(16, 185, 129, 0.15)",
                  paddingHorizontal: 8,
                  paddingVertical: 3,
                  borderRadius: 8
                }}
              >
                <Text style={{ fontFamily: "Inter_700Bold", fontSize: 10, color: palette.success }}>
                  READY TO PLAY
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
              {/* Glowing Charm Avatar */}
              <View
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 32,
                  backgroundColor: `${palette.accent}25`,
                  alignItems: "center",
                  justifyContent: "center",
                  borderWidth: 2,
                  borderColor: palette.accent
                }}
              >
                <Text style={{ fontSize: 34 }}>{primaryCharm.symbolEmoji}</Text>
              </View>

              <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: palette.textPrimary }} numberOfLines={1}>
                  {primaryCharm.name}
                </Text>
                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }} numberOfLines={2}>
                  {primaryCharm.meaning}
                </Text>
              </View>
            </View>

            {/* Rub for Luck Interactive Button */}
            <Pressable
              onPress={handleRubForLuck}
              style={{
                backgroundColor: rubEmpowered ? palette.success : palette.accent,
                borderRadius: 16,
                paddingVertical: 12,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 8
              }}
            >
              <Sparkles size={16} color="#0F0A18" />
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 15, color: "#0F0A18" }}>
                {rubEmpowered ? "✨ Luck Empowered! (+20)" : `Rub for Luck! (${luckyKarma} Energy)`}
              </Text>
            </Pressable>
          </View>
        )}

        {/* Section Tabs Switcher */}
        <View
          style={{
            flexDirection: "row",
            backgroundColor: palette.surface,
            borderRadius: 16,
            padding: 4,
            borderWidth: 1,
            borderColor: palette.border
          }}
        >
          <TabButton
            label="Charms"
            icon={<Sparkles size={13} />}
            active={activeTab === "charms"}
            onPress={() => setActiveTab("charms")}
          />
          <TabButton
            label="Numbers"
            icon={<Hash size={13} />}
            active={activeTab === "numbers"}
            onPress={() => setActiveTab("numbers")}
          />
          <TabButton
            label="Rituals"
            icon={<Bell size={13} />}
            active={activeTab === "reminders"}
            onPress={() => setActiveTab("reminders")}
          />
          <TabButton
            label="Guides"
            icon={<BookOpen size={13} />}
            active={activeTab === "books"}
            onPress={() => setActiveTab("books")}
          />
          <TabButton
            label="Notes"
            icon={<FileText size={13} />}
            active={activeTab === "notes"}
            onPress={() => setActiveTab("notes")}
          />
        </View>

        {/* TAB 1: CHARMS & MASCOTS */}
        {activeTab === "charms" && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                Bingo Talismans & Mascots ({data.charms.length})
              </Text>
              <Pressable
                onPress={() => {
                  setModalType("charm");
                  setIsModalOpen(true);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: palette.accent,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 12
                }}
              >
                <Plus size={14} color="#0F0A18" />
                <Text style={{ color: "#0F0A18", fontFamily: "Baloo2_700Bold", fontSize: 12 }}>
                  Add Charm
                </Text>
              </Pressable>
            </View>

            {data.charms.map((charm) => (
              <View
                key={charm.id}
                style={{
                  backgroundColor: palette.surface,
                  borderRadius: 18,
                  padding: 16,
                  borderWidth: 1.5,
                  borderColor: charm.isActive ? palette.accent : palette.border,
                  gap: 12
                }}
              >
                <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                  <View
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: 24,
                      backgroundColor: charm.isActive ? `${palette.accent}25` : palette.surfaceAlt,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 1,
                      borderColor: charm.isActive ? palette.accent : palette.border
                    }}
                  >
                    <Text style={{ fontSize: 26 }}>{charm.symbolEmoji}</Text>
                  </View>

                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}
                      numberOfLines={1}
                    >
                      {charm.name}
                    </Text>
                    <Text
                      style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}
                      numberOfLines={2}
                    >
                      {charm.meaning}
                    </Text>
                  </View>

                  {/* Equip Toggle */}
                  <Pressable
                    onPress={() => handleToggleCharm(charm.id)}
                    style={{
                      backgroundColor: charm.isActive ? palette.accent : palette.surfaceAlt,
                      paddingHorizontal: 12,
                      paddingVertical: 7,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: charm.isActive ? palette.accent : palette.border
                    }}
                  >
                    <Text
                      style={{
                        color: charm.isActive ? "#0F0A18" : palette.textMuted,
                        fontFamily: "Baloo2_700Bold",
                        fontSize: 12
                      }}
                    >
                      {charm.isActive ? "EQUIPPED" : "EQUIP"}
                    </Text>
                  </Pressable>

                  <Pressable onPress={() => handleDeleteCharm(charm.id)} hitSlop={10}>
                    <Trash2 size={16} color={palette.textMuted} />
                  </Pressable>
                </View>

                {charm.photoUri && (
                  <Image source={{ uri: charm.photoUri }} style={{ width: "100%", height: 140, borderRadius: 12 }} />
                )}
              </View>
            ))}
          </View>
        )}

        {/* TAB 2: LUCKY BINGO NUMBERS */}
        {activeTab === "numbers" && (
          <View style={{ gap: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View>
                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                  Favorite Bingo Balls ({data.luckyNumbers.length})
                </Text>
                <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
                  B-1 to O-75 lucky calls that bring you wins
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setModalType("number");
                  setIsModalOpen(true);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: palette.accent,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 12
                }}
              >
                <Plus size={14} color="#0F0A18" />
                <Text style={{ color: "#0F0A18", fontFamily: "Baloo2_700Bold", fontSize: 12 }}>
                  Add Ball
                </Text>
              </Pressable>
            </View>

            {/* 3D-Styled Bingo Balls Display */}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {data.luckyNumbers.map((num) => {
                const ballColor = getBallColor(num);
                const nickname = BINGO_CALL_NICKNAMES[num];

                return (
                  <View
                    key={num}
                    style={{
                      width: "48%",
                      backgroundColor: palette.surface,
                      borderRadius: 18,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: palette.border,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 12
                    }}
                  >
                    {/* Spherical 3D-styled Bingo Ball */}
                    <View
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 24,
                        backgroundColor: ballColor,
                        alignItems: "center",
                        justifyContent: "center",
                        shadowColor: ballColor,
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: 0.4,
                        shadowRadius: 6,
                        elevation: 4
                      }}
                    >
                      {/* Inner white circle like real bingo balls */}
                      <View
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: 13,
                          backgroundColor: "#FFFFFF",
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "Baloo2_700Bold",
                            fontSize: 12,
                            color: "#0F0A18"
                          }}
                        >
                          {num.split("-")[1] || num}
                        </Text>
                      </View>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                        {num}
                      </Text>
                      {nickname ? (
                        <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                          "{nickname}"
                        </Text>
                      ) : (
                        <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                          Lucky Call
                        </Text>
                      )}
                    </View>

                    <Pressable onPress={() => handleRemoveLuckyNumber(num)} hitSlop={8}>
                      <X size={15} color={palette.textMuted} />
                    </Pressable>
                  </View>
                );
              })}
            </View>

            {/* Famous Bingo Nicknames Guide */}
            <View
              style={{
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 8
              }}
            >
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
                Classic Bingo Call Nicknames:
              </Text>
              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted, lineHeight: 18 }}>
                • B-7: "Lucky Seven" • I-22: "Two Little Ducks"{"\n"}
                • N-38: "Christmas Cake" • G-55: "Snakes Alive"{"\n"}
                • O-77: "Sunset Strip" • B-11: "Legs Eleven"
              </Text>
            </View>
          </View>
        )}

        {/* TAB 3: PRE-GAME RITUALS CHECKLIST */}
        {activeTab === "reminders" && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View>
                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                  Pre-Game Rituals & Routine
                </Text>
                <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
                  Check off your lucky routine before the session starts
                </Text>
              </View>

              <Pressable
                onPress={() => {
                  setModalType("reminder");
                  setIsModalOpen(true);
                }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: palette.accent,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 12
                }}
              >
                <Plus size={14} color="#0F0A18" />
                <Text style={{ color: "#0F0A18", fontFamily: "Baloo2_700Bold", fontSize: 12 }}>
                  Add Ritual
                </Text>
              </Pressable>
            </View>

            <View style={{ gap: 10 }}>
              {data.reminders.map((rem) => (
                <Pressable
                  key={rem.id}
                  onPress={() => handleToggleReminder(rem.id)}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: 14,
                    borderRadius: 16,
                    backgroundColor: palette.surface,
                    borderWidth: 1.5,
                    borderColor: rem.isCompleted ? palette.success : palette.border
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
                    <View
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: 12,
                        backgroundColor: rem.isCompleted ? palette.success : "transparent",
                        borderWidth: 2,
                        borderColor: rem.isCompleted ? palette.success : palette.textMuted,
                        alignItems: "center",
                        justifyContent: "center"
                      }}
                    >
                      {rem.isCompleted && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontFamily: "Baloo2_700Bold",
                          fontSize: 14,
                          color: palette.textPrimary,
                          textDecorationLine: rem.isCompleted ? "line-through" : "none"
                        }}
                      >
                        {rem.text}
                      </Text>
                      <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 10, color: palette.accent, textTransform: "uppercase" }}>
                        {rem.category}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation();
                      handleDeleteReminder(rem.id);
                    }}
                    hitSlop={8}
                  >
                    <Trash2 size={16} color={palette.textMuted} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          </View>
        )}

        {/* TAB 4: LUCKY BOOKS & STRATEGY */}
        {activeTab === "books" && (
          <View style={{ gap: 14 }}>
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
              Bingo Strategy & Probability Guides
            </Text>

            <View style={{ gap: 12 }}>
              {data.books.map((b) => (
                <View
                  key={b.id}
                  style={{
                    backgroundColor: palette.surface,
                    borderRadius: 18,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: palette.border,
                    gap: 8
                  }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: palette.textPrimary }}>
                        {b.title}
                      </Text>
                      <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.accent }}>
                        {b.author}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", gap: 2 }}>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} size={12} color="#FFB800" fill="#FFB800" />
                      ))}
                    </View>
                  </View>

                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 13, color: palette.textMuted, lineHeight: 18 }}>
                    💡 {b.keyTakeaway}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* TAB 5: LUCKY NOTES & OMENS */}
        {activeTab === "notes" && (
          <View style={{ gap: 14 }}>
            <View>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                Lucky Journal & Hall Omens
              </Text>
              <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}>
                Record winning tables, lucky callers, dreams and bingo signs
              </Text>
            </View>

            <TextInput
              value={notesDraft}
              onChangeText={setNotesDraft}
              multiline
              numberOfLines={6}
              placeholder="e.g. Table 7 near the side door brought a $1,200 coverall win. Always play blue and pink cards on Thursdays."
              placeholderTextColor={palette.textMuted}
              style={{
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 16,
                color: palette.textPrimary,
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                borderWidth: 1,
                borderColor: palette.border,
                minHeight: 120,
                textAlignVertical: "top"
              }}
            />

            <Pressable
              onPress={handleSaveNotes}
              style={{
                backgroundColor: palette.accent,
                borderRadius: 16,
                paddingVertical: 14,
                alignItems: "center",
                justifyContent: "center"
              }}
            >
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 16, color: "#0F0A18" }}>
                Save Lucky Journal
              </Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* Add Modal */}
      <Modal visible={isModalOpen} animationType="slide" transparent onRequestClose={() => setIsModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" }}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setIsModalOpen(false)} />
          <View
            style={{
              backgroundColor: palette.surface,
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 24,
              gap: 16,
              borderWidth: 1,
              borderColor: palette.border
            }}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: palette.textPrimary }}>
                {modalType === "charm"
                  ? "Add Lucky Talisman or Mascot"
                  : modalType === "number"
                  ? "Add Favorite Bingo Ball"
                  : "Add Pre-Game Ritual"}
              </Text>
              <Pressable onPress={() => setIsModalOpen(false)}>
                <X size={18} color={palette.textSecondary} />
              </Pressable>
            </View>

            {/* ADD CHARM FORM */}
            {modalType === "charm" && (
              <View style={{ gap: 12 }}>
                <View style={{ gap: 4 }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textSecondary }}>
                    CHOOSE EMOJI ICON
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {["🧝", "🦩", "🍀", "🐎", "🪙", "🐘", "🐱", "🐞", "🎲", "🪑", "✨", "💎", "🔮", "🧿"].map((em) => (
                      <Pressable
                        key={em}
                        onPress={() => setCharmEmoji(em)}
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 22,
                          backgroundColor: charmEmoji === em ? palette.accent : palette.surfaceAlt,
                          alignItems: "center",
                          justifyContent: "center"
                        }}
                      >
                        <Text style={{ fontSize: 24 }}>{em}</Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>

                <View style={{ gap: 4 }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textSecondary }}>
                    TALISMAN NAME
                  </Text>
                  <TextInput
                    value={charmName}
                    onChangeText={setCharmName}
                    placeholder="e.g. Purple Troll Doll, Lucky Silver Coin"
                    placeholderTextColor={palette.textMuted}
                    style={{
                      backgroundColor: palette.surfaceAlt,
                      borderRadius: 12,
                      padding: 12,
                      color: palette.textPrimary,
                      fontFamily: "Inter_600SemiBold"
                    }}
                  />
                </View>

                <View style={{ gap: 4 }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textSecondary }}>
                    LUCKY MEANING / LORE
                  </Text>
                  <TextInput
                    value={charmMeaning}
                    onChangeText={setCharmMeaning}
                    placeholder="e.g. Rub hair before the Coverall jackpot starts"
                    placeholderTextColor={palette.textMuted}
                    style={{
                      backgroundColor: palette.surfaceAlt,
                      borderRadius: 12,
                      padding: 12,
                      color: palette.textPrimary,
                      fontFamily: "Inter_400Regular"
                    }}
                  />
                </View>

                <Pressable
                  onPress={pickPhoto}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    backgroundColor: palette.surfaceAlt,
                    padding: 12,
                    borderRadius: 12,
                    borderWidth: 1,
                    borderColor: palette.border,
                    borderStyle: "dashed"
                  }}
                >
                  <Camera size={16} color={palette.textMuted} />
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                    {charmPhoto ? "Photo Attached ✓" : "Attach Photo of Real Object"}
                  </Text>
                </Pressable>

                <PrimaryButton label="Save Talisman" onPress={handleAddCharm} />
              </View>
            )}

            {/* ADD BINGO BALL NUMBER FORM */}
            {modalType === "number" && (
              <View style={{ gap: 14 }}>
                <View style={{ gap: 6 }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textSecondary }}>
                    SELECT BINGO LETTER
                  </Text>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    {(["B", "I", "N", "G", "O"] as const).map((lettr) => {
                      const isSelected = numberLetter === lettr;
                      const colColor = getBallColor(lettr);
                      return (
                        <Pressable
                          key={lettr}
                          onPress={() => setNumberLetter(lettr)}
                          style={{
                            flex: 1,
                            paddingVertical: 12,
                            borderRadius: 14,
                            backgroundColor: isSelected ? colColor : palette.surfaceAlt,
                            alignItems: "center",
                            borderWidth: 1,
                            borderColor: isSelected ? colColor : palette.border
                          }}
                        >
                          <Text
                            style={{
                              fontFamily: "Baloo2_700Bold",
                              fontSize: 18,
                              color: isSelected ? "#FFFFFF" : palette.textPrimary
                            }}
                          >
                            {lettr}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                <View style={{ gap: 6 }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textSecondary }}>
                    BALL NUMBER (1 - 75)
                  </Text>
                  <TextInput
                    value={numberValue}
                    onChangeText={setNumberValue}
                    keyboardType="number-pad"
                    placeholder="7"
                    placeholderTextColor={palette.textMuted}
                    style={{
                      backgroundColor: palette.surfaceAlt,
                      borderRadius: 14,
                      padding: 14,
                      fontSize: 18,
                      fontFamily: "Baloo2_700Bold",
                      color: palette.textPrimary,
                      textAlign: "center"
                    }}
                  />
                </View>

                <PrimaryButton label="Save Bingo Ball" onPress={handleAddLuckyNumber} />
              </View>
            )}

            {/* ADD RITUAL FORM */}
            {modalType === "reminder" && (
              <View style={{ gap: 12 }}>
                <TextInput
                  value={reminderText}
                  onChangeText={setReminderText}
                  placeholder="e.g. Lay out daubers in winning color sequence"
                  placeholderTextColor={palette.textMuted}
                  style={{
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 12,
                    padding: 12,
                    color: palette.textPrimary,
                    fontFamily: "Inter_600SemiBold"
                  }}
                />

                <View style={{ flexDirection: "row", gap: 8 }}>
                  {(["ritual", "preparation", "mindset"] as const).map((cat) => (
                    <Pressable
                      key={cat}
                      onPress={() => setReminderCategory(cat)}
                      style={{
                        flex: 1,
                        paddingVertical: 10,
                        borderRadius: 12,
                        backgroundColor: reminderCategory === cat ? palette.accent : palette.surfaceAlt,
                        alignItems: "center"
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Inter_700Bold",
                          fontSize: 11,
                          color: reminderCategory === cat ? "#0F0A18" : palette.textMuted,
                          textTransform: "capitalize"
                        }}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                <PrimaryButton label="Save Ritual" onPress={handleAddReminder} />
              </View>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function TabButton({
  label,
  icon,
  active,
  onPress
}: {
  label: string;
  icon: React.ReactNode;
  active: boolean;
  onPress: () => void;
}) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <Pressable
      onPress={onPress}
      style={{
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: active ? palette.accent : "transparent"
      }}
    >
      {React.isValidElement<{ color?: string }>(icon)
        ? React.cloneElement(icon, { color: active ? "#0F0A18" : palette.textMuted })
        : icon}
      <Text
        style={{
          color: active ? "#0F0A18" : palette.textMuted,
          fontFamily: active ? "Baloo2_700Bold" : "Inter_600SemiBold",
          fontSize: 11
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
