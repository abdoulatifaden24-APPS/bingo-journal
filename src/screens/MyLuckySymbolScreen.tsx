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
  StyleSheet,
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
  Tag
} from "lucide-react-native";
import { useSettingsStore } from "@/store/useSettingsStore";
import { getSetting, setSetting } from "@/db/database";
import PrimaryButton from "@/components/PrimaryButton";

type SectionTab = "charms" | "books" | "reminders" | "notes";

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

const STORAGE_KEY = "my_lucky_symbols_data_v1";

const DEFAULT_CHARMS: LuckyCharm[] = [
  {
    id: "charm_1",
    name: "Four-Leaf Clover",
    symbolEmoji: "🍀",
    meaning: "Traditional symbol for good fortune and triple payouts.",
    isActive: true,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_2",
    name: "Golden Lucky Dauber",
    symbolEmoji: "✨",
    meaning: "Brings fast reaction and clear eyes on the card.",
    isActive: true,
    photoUri: null,
    createdAt: new Date().toISOString()
  },
  {
    id: "charm_3",
    name: "Lucky Elephant",
    symbolEmoji: "🐘",
    meaning: "Trunk pointed up to shower lucky energy onto paper cards.",
    isActive: false,
    photoUri: null,
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_BOOKS: LuckyBook[] = [
  {
    id: "book_1",
    title: "Bingo Winning Strategies & Pattern Secrets",
    author: "Elena Vance",
    keyTakeaway: "Play fewer cards with full attention rather than too many cards in a rush.",
    rating: 5,
    createdAt: new Date().toISOString()
  }
];

const DEFAULT_REMINDERS: LuckyReminder[] = [
  {
    id: "rem_1",
    text: "Arrive 15 minutes early to pick seats near the caller board",
    category: "preparation",
    isCompleted: false,
    createdAt: new Date().toISOString()
  },
  {
    id: "rem_2",
    text: "Rub lucky dauber before the first ball is drawn",
    category: "ritual",
    isCompleted: true,
    createdAt: new Date().toISOString()
  },
  {
    id: "rem_3",
    text: "Stay calm and focused during Coverall jackpots",
    category: "mindset",
    isCompleted: false,
    createdAt: new Date().toISOString()
  }
];

const EMOJI_PRESETS = ["🍀", "✨", "💎", "🔮", "🧿", "🐘", "🪙", "🪶", "🎲", "🐞", "🧲", "🕯️", "🧧", "🌟", "🦉", "🦄"];

export default function MyLuckySymbolScreen() {
  const palette = useSettingsStore((s) => s.palette);

  const [activeTab, setActiveTab] = useState<SectionTab>("charms");
  const [data, setData] = useState<LuckyData>({
    charms: DEFAULT_CHARMS,
    books: DEFAULT_BOOKS,
    reminders: DEFAULT_REMINDERS,
    luckyNumbers: ["B-7", "I-22", "N-38", "G-55", "O-77"],
    generalNotes: "Seat 14 near the side speaker has brought 3 consecutive line wins."
  });

  const [notesDraft, setNotesDraft] = useState(data.generalNotes);
  const [numberInput, setNumberInput] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<"charm" | "book" | "reminder" | null>(null);

  // Modal Form States
  const [charmName, setCharmName] = useState("");
  const [charmEmoji, setCharmEmoji] = useState("🍀");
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
            charms: Array.isArray(saved.charms) ? saved.charms : DEFAULT_CHARMS,
            books: Array.isArray(saved.books) ? saved.books : DEFAULT_BOOKS,
            reminders: Array.isArray(saved.reminders) ? saved.reminders : DEFAULT_REMINDERS,
            luckyNumbers: Array.isArray(saved.luckyNumbers) ? saved.luckyNumbers : ["B-7", "I-22", "N-38", "G-55", "O-77"],
            generalNotes: typeof saved.generalNotes === "string" ? saved.generalNotes : ""
          });
          setNotesDraft(typeof saved.generalNotes === "string" ? saved.generalNotes : "");
        }
      } catch (e) {
        // use default
      }
    })();
  }, []);

  const persistData = async (updated: LuckyData) => {
    setData(updated);
    try {
      await setSetting(STORAGE_KEY, updated);
    } catch (e) {
      // ignore
    }
  };

  // Charm Handlers
  const handleToggleCharm = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updatedCharms = data.charms.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c));
    persistData({ ...data, charms: updatedCharms });
  };

  const handleDeleteCharm = (id: string) => {
    Alert.alert("Delete Lucky Charm?", "Are you sure you want to remove this charm?", [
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
      Alert.alert("Missing Name", "Please enter a name for your lucky charm.");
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

  // Book Handlers
  const handleAddBook = () => {
    if (!bookTitle.trim()) {
      Alert.alert("Missing Title", "Please enter a title for your lucky book or guide.");
      return;
    }
    const newBook: LuckyBook = {
      id: `book_${Date.now().toString(36)}`,
      title: bookTitle.trim(),
      author: bookAuthor.trim(),
      keyTakeaway: bookTakeaway.trim(),
      rating: bookRating,
      createdAt: new Date().toISOString()
    };
    persistData({ ...data, books: [newBook, ...data.books] });
    setBookTitle("");
    setBookAuthor("");
    setBookTakeaway("");
    setBookRating(5);
    setIsModalOpen(false);
  };

  const handleDeleteBook = (id: string) => {
    Alert.alert("Delete Book Entry?", "Remove this lucky guide from your collection?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const updatedBooks = data.books.filter((b) => b.id !== id);
          persistData({ ...data, books: updatedBooks });
        }
      }
    ]);
  };

  // Reminder Handlers
  const handleToggleReminder = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const updatedReminders = data.reminders.map((r) =>
      r.id === id ? { ...r, isCompleted: !r.isCompleted } : r
    );
    persistData({ ...data, reminders: updatedReminders });
  };

  const handleAddReminder = () => {
    if (!reminderText.trim()) {
      Alert.alert("Missing Reminder", "Please enter a reminder or ritual.");
      return;
    }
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
    const updatedReminders = data.reminders.filter((r) => r.id !== id);
    persistData({ ...data, reminders: updatedReminders });
  };

  // Lucky Number Handlers
  const handleAddNumber = () => {
    const trimmed = numberInput.trim().toUpperCase();
    if (!trimmed) return;
    if (data.luckyNumbers.includes(trimmed)) {
      setNumberInput("");
      return;
    }
    const updatedNumbers = [...data.luckyNumbers, trimmed];
    persistData({ ...data, luckyNumbers: updatedNumbers });
    setNumberInput("");
  };

  const handleRemoveNumber = (num: string) => {
    const updatedNumbers = data.luckyNumbers.filter((n) => n !== num);
    persistData({ ...data, luckyNumbers: updatedNumbers });
  };

  const handleSaveNotes = () => {
    persistData({ ...data, generalNotes: notesDraft.trim() });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert("Saved", "Your lucky notes and rituals have been saved.");
  };

  // Photo picker for charm
  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Please grant photo library access to attach a picture.");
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

  const activeCharmsCount = useMemo(() => data.charms.filter((c) => c.isActive).length, [data.charms]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 18, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ gap: 2 }}>
            <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 26 }}>
              Lucky Symbols
            </Text>
            <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13 }}>
              Charms, ritual reminders, lucky books & notes
            </Text>
          </View>

          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              backgroundColor: `${palette.accent}20`,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: `${palette.accent}50`
            }}
          >
            <Sparkles size={14} color={palette.accent} />
            <Text style={{ color: palette.accent, fontFamily: "Inter_700Bold", fontSize: 12 }}>
              {activeCharmsCount} Active
            </Text>
          </View>
        </View>

        {/* Section Segment Tabs */}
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
            icon={<Sparkles size={14} />}
            active={activeTab === "charms"}
            onPress={() => setActiveTab("charms")}
          />
          <TabButton
            label="Books"
            icon={<BookOpen size={14} />}
            active={activeTab === "books"}
            onPress={() => setActiveTab("books")}
          />
          <TabButton
            label="Reminders"
            icon={<Bell size={14} />}
            active={activeTab === "reminders"}
            onPress={() => setActiveTab("reminders")}
          />
          <TabButton
            label="Notes"
            icon={<FileText size={14} />}
            active={activeTab === "notes"}
            onPress={() => setActiveTab("notes")}
          />
        </View>

        {/* TAB 1: LUCKY CHARMS */}
        {activeTab === "charms" && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                Lucky Charms & Talismans
              </Text>
              <Pressable
                onPress={() => {
                  setModalType("charm");
                  setIsModalOpen(true);
                }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: pressed ? `${palette.accent}30` : `${palette.accent}20`,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: `${palette.accent}60`
                })}
              >
                <Plus size={14} color={palette.accent} />
                <Text style={{ color: palette.accent, fontFamily: "Inter_700Bold", fontSize: 12 }}>
                  Add Charm
                </Text>
              </Pressable>
            </View>

            {data.charms.length === 0 ? (
              <EmptyNotice text="No lucky charms added yet. Tap '+ Add Charm' to create your first talisman!" />
            ) : (
              data.charms.map((charm) => (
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
                        width: 46,
                        height: 46,
                        borderRadius: 23,
                        backgroundColor: charm.isActive ? `${palette.accent}25` : palette.surfaceAlt,
                        alignItems: "center",
                        justifyContent: "center",
                        borderWidth: 1,
                        borderColor: charm.isActive ? palette.accent : palette.border
                      }}
                    >
                      <Text style={{ fontSize: 24 }}>{charm.symbolEmoji}</Text>
                    </View>

                    <View style={{ flex: 1, gap: 2 }}>
                      <Text
                        style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}
                        numberOfLines={1}
                      >
                        {charm.name}
                      </Text>
                      {charm.meaning ? (
                        <Text
                          style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 12 }}
                          numberOfLines={2}
                        >
                          {charm.meaning}
                        </Text>
                      ) : null}
                    </View>

                    <Pressable
                      onPress={() => handleToggleCharm(charm.id)}
                      style={({ pressed }) => ({
                        backgroundColor: charm.isActive ? palette.accent : palette.surfaceAlt,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 10,
                        borderWidth: 1,
                        borderColor: charm.isActive ? palette.accent : palette.border,
                        opacity: pressed ? 0.8 : 1
                      })}
                    >
                      <Text
                        style={{
                          color: charm.isActive ? "#0F0A18" : palette.textMuted,
                          fontFamily: "Inter_700Bold",
                          fontSize: 11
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
                    <Image
                      source={{ uri: charm.photoUri }}
                      style={{ width: "100%", height: 140, borderRadius: 12 }}
                    />
                  )}
                </View>
              ))
            )}
          </View>
        )}

        {/* TAB 2: LUCKY BOOKS */}
        {activeTab === "books" && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                Lucky Books & Guides
              </Text>
              <Pressable
                onPress={() => {
                  setModalType("book");
                  setIsModalOpen(true);
                }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: pressed ? `${palette.accent}30` : `${palette.accent}20`,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: `${palette.accent}60`
                })}
              >
                <Plus size={14} color={palette.accent} />
                <Text style={{ color: palette.accent, fontFamily: "Inter_700Bold", fontSize: 12 }}>
                  Add Book
                </Text>
              </Pressable>
            </View>

            {data.books.length === 0 ? (
              <EmptyNotice text="No lucky books or strategy notes saved yet. Tap '+ Add Book' to record your favorite guides." />
            ) : (
              data.books.map((book) => (
                <View
                  key={book.id}
                  style={{
                    backgroundColor: palette.surface,
                    borderRadius: 18,
                    padding: 16,
                    borderWidth: 1,
                    borderColor: palette.border,
                    gap: 10
                  }}
                >
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
                        {book.title}
                      </Text>
                      {book.author ? (
                        <Text style={{ color: palette.accent, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                          by {book.author}
                        </Text>
                      ) : null}
                    </View>

                    <Pressable onPress={() => handleDeleteBook(book.id)} hitSlop={10}>
                      <Trash2 size={16} color={palette.textMuted} />
                    </Pressable>
                  </View>

                  {/* Rating Stars */}
                  <View style={{ flexDirection: "row", gap: 4 }}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={14}
                        color={star <= book.rating ? palette.accent : palette.border}
                        fill={star <= book.rating ? palette.accent : "transparent"}
                      />
                    ))}
                  </View>

                  {book.keyTakeaway ? (
                    <View
                      style={{
                        backgroundColor: palette.surfaceAlt,
                        borderRadius: 12,
                        padding: 10,
                        borderLeftWidth: 3,
                        borderLeftColor: palette.accent
                      }}
                    >
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16 }}>
                        "{book.keyTakeaway}"
                      </Text>
                    </View>
                  ) : null}
                </View>
              ))
            )}
          </View>
        )}

        {/* TAB 3: REMINDERS & RITUALS */}
        {activeTab === "reminders" && (
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 18 }}>
                Pre-Game Rituals & Reminders
              </Text>
              <Pressable
                onPress={() => {
                  setModalType("reminder");
                  setIsModalOpen(true);
                }}
                style={({ pressed }) => ({
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  backgroundColor: pressed ? `${palette.accent}30` : `${palette.accent}20`,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: `${palette.accent}60`
                })}
              >
                <Plus size={14} color={palette.accent} />
                <Text style={{ color: palette.accent, fontFamily: "Inter_700Bold", fontSize: 12 }}>
                  Add Ritual
                </Text>
              </Pressable>
            </View>

            {data.reminders.length === 0 ? (
              <EmptyNotice text="No rituals or reminders yet. Tap '+ Add Ritual' to make sure you never miss a pre-game step." />
            ) : (
              data.reminders.map((rem) => (
                <Pressable
                  key={rem.id}
                  onPress={() => handleToggleReminder(rem.id)}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    backgroundColor: palette.surface,
                    borderRadius: 16,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: rem.isCompleted ? palette.success : palette.border,
                    opacity: pressed ? 0.85 : 1
                  })}
                >
                  <View
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: 12,
                      backgroundColor: rem.isCompleted ? palette.success : palette.surfaceAlt,
                      borderWidth: 1.5,
                      borderColor: rem.isCompleted ? palette.success : palette.border,
                      alignItems: "center",
                      justifyContent: "center"
                    }}
                  >
                    {rem.isCompleted && <Check size={14} color="#0F0A18" strokeWidth={3} />}
                  </View>

                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={{
                        color: rem.isCompleted ? palette.textMuted : palette.textPrimary,
                        fontFamily: "Inter_600SemiBold",
                        fontSize: 14,
                        textDecorationLine: rem.isCompleted ? "line-through" : "none"
                      }}
                    >
                      {rem.text}
                    </Text>
                    <Text
                      style={{
                        color: palette.accent,
                        fontFamily: "Inter_400Regular",
                        fontSize: 10,
                        textTransform: "uppercase"
                      }}
                    >
                      {rem.category}
                    </Text>
                  </View>

                  <Pressable onPress={() => handleDeleteReminder(rem.id)} hitSlop={10}>
                    <Trash2 size={16} color={palette.textMuted} />
                  </Pressable>
                </Pressable>
              ))
            )}
          </View>
        )}

        {/* TAB 4: LUCKY NUMBERS & NOTES */}
        {activeTab === "notes" && (
          <View style={{ gap: 18 }}>
            {/* Lucky Numbers Chip Cloud */}
            <View
              style={{
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 12
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Hash size={18} color={palette.accent} />
                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
                  Favorite Lucky Numbers
                </Text>
              </View>

              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {data.luckyNumbers.map((num) => (
                  <View
                    key={num}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                      backgroundColor: `${palette.accent}20`,
                      borderRadius: 12,
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                      borderWidth: 1,
                      borderColor: `${palette.accent}50`
                    }}
                  >
                    <Text style={{ color: palette.accent, fontFamily: "Baloo2_700Bold", fontSize: 13 }}>
                      {num}
                    </Text>
                    <Pressable onPress={() => handleRemoveNumber(num)} hitSlop={8}>
                      <X size={13} color={palette.accent} />
                    </Pressable>
                  </View>
                ))}
              </View>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <TextInput
                  value={numberInput}
                  onChangeText={setNumberInput}
                  placeholder="e.g. B-11 or 77"
                  placeholderTextColor={palette.textMuted}
                  autoCapitalize="characters"
                  style={{
                    flex: 1,
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    color: palette.textPrimary,
                    fontFamily: "Inter_600SemiBold",
                    fontSize: 13,
                    borderWidth: 1,
                    borderColor: palette.border
                  }}
                />
                <Pressable
                  onPress={handleAddNumber}
                  style={{
                    backgroundColor: palette.accent,
                    borderRadius: 12,
                    paddingHorizontal: 14,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Text style={{ color: "#0F0A18", fontFamily: "Baloo2_700Bold", fontSize: 13 }}>
                    Add
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* General Lucky Notes */}
            <View
              style={{
                backgroundColor: palette.surface,
                borderRadius: 18,
                padding: 16,
                borderWidth: 1,
                borderColor: palette.border,
                gap: 12
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <FileText size={18} color={palette.accent} />
                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 16 }}>
                  Lucky Journal & Omens
                </Text>
              </View>

              <TextInput
                value={notesDraft}
                onChangeText={setNotesDraft}
                placeholder="Record lucky seats, lucky dauber colors, patterns you dream about..."
                placeholderTextColor={palette.textMuted}
                multiline
                numberOfLines={6}
                style={{
                  backgroundColor: palette.surfaceAlt,
                  borderRadius: 14,
                  padding: 12,
                  minHeight: 120,
                  textAlignVertical: "top",
                  color: palette.textPrimary,
                  fontFamily: "Inter_400Regular",
                  fontSize: 13,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              />

              <PrimaryButton label="Save Lucky Notes" onPress={handleSaveNotes} />
            </View>
          </View>
        )}
      </ScrollView>

      {/* MODAL FOR CREATING CHARM, BOOK, OR RITUAL */}
      <Modal visible={isModalOpen} animationType="slide" transparent>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: "rgba(0,0,0,0.7)",
              justifyContent: "flex-end"
            }}
          >
            <View
              style={{
                backgroundColor: palette.surface,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 22,
                gap: 16,
                borderWidth: 1,
                borderColor: palette.border,
                maxHeight: "85%"
              }}
            >
              {/* Modal Header */}
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ color: palette.textPrimary, fontFamily: "Baloo2_700Bold", fontSize: 20 }}>
                  {modalType === "charm"
                    ? "Add Lucky Charm"
                    : modalType === "book"
                    ? "Add Lucky Book"
                    : "Add Pre-Game Ritual"}
                </Text>
                <Pressable onPress={() => setIsModalOpen(false)} hitSlop={10}>
                  <X size={20} color={palette.textMuted} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
                {/* CHARM FORM */}
                {modalType === "charm" && (
                  <>
                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        CHOOSE EMOJI SYMBOL
                      </Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                        {EMOJI_PRESETS.map((em) => (
                          <Pressable
                            key={em}
                            onPress={() => setCharmEmoji(em)}
                            style={{
                              width: 38,
                              height: 38,
                              borderRadius: 19,
                              backgroundColor: charmEmoji === em ? `${palette.accent}30` : palette.surfaceAlt,
                              alignItems: "center",
                              justifyContent: "center",
                              borderWidth: 1.5,
                              borderColor: charmEmoji === em ? palette.accent : palette.border
                            }}
                          >
                            <Text style={{ fontSize: 18 }}>{em}</Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        CHARM NAME
                      </Text>
                      <TextInput
                        value={charmName}
                        onChangeText={setCharmName}
                        placeholder="e.g. Purple Horseshoe Dauber"
                        placeholderTextColor={palette.textMuted}
                        style={inputStyle(palette)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        MEANING / WHY IT BRINGS LUCK
                      </Text>
                      <TextInput
                        value={charmMeaning}
                        onChangeText={setCharmMeaning}
                        placeholder="e.g. Won my first coverall jackpot with this talisman"
                        placeholderTextColor={palette.textMuted}
                        multiline
                        numberOfLines={3}
                        style={[inputStyle(palette), { height: 70, textAlignVertical: "top" }]}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        PHOTO (OPTIONAL)
                      </Text>
                      {charmPhoto ? (
                        <View style={{ position: "relative" }}>
                          <Image source={{ uri: charmPhoto }} style={{ width: "100%", height: 120, borderRadius: 12 }} />
                          <Pressable
                            onPress={() => setCharmPhoto(null)}
                            style={{
                              position: "absolute",
                              top: 8,
                              right: 8,
                              backgroundColor: "#0F0A18CC",
                              borderRadius: 14,
                              padding: 4
                            }}
                          >
                            <X size={14} color="#FBF8FF" />
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          onPress={pickPhoto}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 8,
                            backgroundColor: palette.surfaceAlt,
                            borderRadius: 12,
                            paddingVertical: 12,
                            borderWidth: 1,
                            borderColor: palette.border,
                            borderStyle: "dashed"
                          }}
                        >
                          <Camera size={16} color={palette.textMuted} />
                          <Text style={{ color: palette.textMuted, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                            Attach Photo from Library
                          </Text>
                        </Pressable>
                      )}
                    </View>

                    <PrimaryButton label="Save Lucky Charm" onPress={handleAddCharm} />
                  </>
                )}

                {/* BOOK FORM */}
                {modalType === "book" && (
                  <>
                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        BOOK / GUIDE TITLE
                      </Text>
                      <TextInput
                        value={bookTitle}
                        onChangeText={setBookTitle}
                        placeholder="e.g. The Bingo Master's Playbook"
                        placeholderTextColor={palette.textMuted}
                        style={inputStyle(palette)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        AUTHOR / SOURCE
                      </Text>
                      <TextInput
                        value={bookAuthor}
                        onChangeText={setBookAuthor}
                        placeholder="e.g. Richard Sparks"
                        placeholderTextColor={palette.textMuted}
                        style={inputStyle(palette)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        RATING
                      </Text>
                      <View style={{ flexDirection: "row", gap: 10 }}>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Pressable key={star} onPress={() => setBookRating(star)}>
                            <Star
                              size={24}
                              color={star <= bookRating ? palette.accent : palette.border}
                              fill={star <= bookRating ? palette.accent : "transparent"}
                            />
                          </Pressable>
                        ))}
                      </View>
                    </View>

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        KEY TAKEAWAY / FAVORITE QUOTE
                      </Text>
                      <TextInput
                        value={bookTakeaway}
                        onChangeText={setBookTakeaway}
                        placeholder="e.g. Always keep track of called speed numbers"
                        placeholderTextColor={palette.textMuted}
                        multiline
                        numberOfLines={3}
                        style={[inputStyle(palette), { height: 70, textAlignVertical: "top" }]}
                      />
                    </View>

                    <PrimaryButton label="Save Lucky Book" onPress={handleAddBook} />
                  </>
                )}

                {/* REMINDER FORM */}
                {modalType === "reminder" && (
                  <>
                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        RITUAL / REMINDER TEXT
                      </Text>
                      <TextInput
                        value={reminderText}
                        onChangeText={setReminderText}
                        placeholder="e.g. Check all 4 corners right after the 10th ball"
                        placeholderTextColor={palette.textMuted}
                        style={inputStyle(palette)}
                      />
                    </View>

                    <View style={{ gap: 6 }}>
                      <Text style={{ color: palette.textSecondary, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>
                        CATEGORY
                      </Text>
                      <View style={{ flexDirection: "row", gap: 8 }}>
                        {(["ritual", "preparation", "mindset"] as const).map((cat) => (
                          <Pressable
                            key={cat}
                            onPress={() => setReminderCategory(cat)}
                            style={{
                              flex: 1,
                              paddingVertical: 10,
                              borderRadius: 12,
                              backgroundColor: reminderCategory === cat ? `${palette.accent}25` : palette.surfaceAlt,
                              borderWidth: 1,
                              borderColor: reminderCategory === cat ? palette.accent : palette.border,
                              alignItems: "center"
                            }}
                          >
                            <Text
                              style={{
                                color: reminderCategory === cat ? palette.accent : palette.textMuted,
                                fontFamily: "Inter_700Bold",
                                fontSize: 11,
                                textTransform: "capitalize"
                              }}
                            >
                              {cat}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    </View>

                    <PrimaryButton label="Save Ritual" onPress={handleAddReminder} />
                  </>
                )}
              </ScrollView>
            </View>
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
        gap: 6,
        paddingVertical: 10,
        borderRadius: 12,
        backgroundColor: active ? `${palette.accent}25` : "transparent",
        borderWidth: active ? 1 : 0,
        borderColor: palette.accent
      }}
    >
      {React.isValidElement<{ color?: string }>(icon)
        ? React.cloneElement(icon, { color: active ? palette.accent : palette.textMuted })
        : icon}
      <Text
        style={{
          color: active ? palette.accent : palette.textMuted,
          fontFamily: active ? "Inter_700Bold" : "Inter_600SemiBold",
          fontSize: 12
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function EmptyNotice({ text }: { text: string }) {
  const palette = useSettingsStore((s) => s.palette);
  return (
    <View
      style={{
        backgroundColor: palette.surface,
        borderRadius: 16,
        padding: 24,
        borderWidth: 1,
        borderColor: palette.border,
        alignItems: "center",
        justifyContent: "center",
        gap: 8
      }}
    >
      <Sparkles size={24} color={palette.textMuted} />
      <Text style={{ color: palette.textMuted, fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center" }}>
        {text}
      </Text>
    </View>
  );
}

function inputStyle(palette: ReturnType<typeof useSettingsStore.getState>["palette"]) {
  return {
    backgroundColor: palette.surfaceAlt,
    borderRadius: 12,
    padding: 12,
    color: palette.textPrimary,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    borderWidth: 1,
    borderColor: palette.border
  } as const;
}
