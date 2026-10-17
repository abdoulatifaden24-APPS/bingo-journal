import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  Modal,
  TextInput,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  StyleProp,
  ViewStyle,
  Linking
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withRepeat,
  withSequence,
  cancelAnimation,
  withTiming,
  Easing,
  FadeInDown
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import * as Clipboard from "expo-clipboard";
import {
  Sparkles,
  Send,
  X,
  RotateCcw,
  CheckCircle2,
  Mic,
  Square,
  ExternalLink,
  Copy,
  Check,
  Bell,
  ArrowUpRight,
  BookOpen,
  TrendingUp,
  MapPin,
  Key,
  Eye,
  EyeOff,
  Cpu,
  Settings
} from "lucide-react-native";
import { useSettingsStore } from "@/store/useSettingsStore";
import { useTheme } from "@/context/ThemeContext";
import AnimatedGradientHeader from "@/components/AnimatedGradientHeader";
import {
  sendMessageToLuckyAI,
  ChatMessage,
  AIResponse
} from "@/services/aiAssistantService";
import { testGeminiConnection, GeminiTestResult } from "@/services/geminiService";
import { formatCurrency } from "@/utils/format";
import { formatNotificationTime } from "@/services/notificationService";

// ------------------------------------------------------------------
// SAFE SPEECH RECOGNITION LOADER
// Runtime require inside try/catch — avoids crash in Expo Go where the
// native module ExpoSpeechRecognition does not exist.
// ------------------------------------------------------------------
let SpeechModule: any = null;
let _rawSpeechEvent: ((name: string, cb: (e: any) => void) => void) | null = null;

try {
  const sr = require("expo-speech-recognition");
  SpeechModule = sr.ExpoSpeechRecognitionModule ?? null;
  _rawSpeechEvent = sr.useSpeechRecognitionEvent ?? null;
} catch {
  // Expo Go — native module absent, voice gracefully disabled
}

const VOICE_AVAILABLE = SpeechModule !== null;

// ------------------------------------------------------------------
// QUICK SUGGESTION CHIPS
// ------------------------------------------------------------------
const SUGGESTION_CHIPS = [
  { label: "Budget & Bankroll 💰", prompt: "I have 4000 this month my rent is 2400 please calculate for me" },
  { label: "My Badges & Rank 🏆", prompt: "Show my player rank and achievements" },
  { label: "Granville Strategy 📐", prompt: "Explain the Granville bingo strategy and rules" },
  { label: "Tippett Theory 🎯", prompt: "Explain Tippett theory for coveralls vs short games" },
  { label: "50/30/20 Budget 💰", prompt: "How does the 50/30/20 budget apply to bingo bankrolls?" },
  { label: "Daily Motivation 🌟", prompt: "Give me today's motivational mindset tip" },
  { label: "Finance Book Pick 📚", prompt: "Recommend a finance book with key takeaways" },
  { label: "Schedule Daily Alerts 🔔", prompt: "Enable daily mindset notifications at 9 AM" },
  { label: "Show My Net Profit 📊", prompt: "Show my net profit" },
  { label: "Log a $20 Game 🎲", prompt: "Log a $20 game" },
  { label: "How to Export CSV? 📂", prompt: "How do I export CSV?" }
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "init-1",
  sender: "assistant",
  text: "Hello, Lucky Player! 🍀 I'm **Lucky AI**, your full-spectrum Bingo, Financial & Personal Development Assistant.\n\nI can:\n• 🎲 **Log game sessions** and calculate bankroll ROI\n• 📐 **Analyze bingo math** (Granville system, Tippett theory, odds)\n• 💰 **Provide money advice** (50/30/20 rule, house money trap, streak psychology)\n• 🔔 **Schedule daily notifications** (mindset quotes, book summaries & video concepts)\n• 🌐 **Delegate queries** to ChatGPT, Claude, or DeepSeek for second opinions\n\nTap the 🎙️ mic to speak, or pick an option below. How can I help you win today?",
  timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
};

// ------------------------------------------------------------------
// VOICE HOOK
// ------------------------------------------------------------------
type VoiceStatus = "idle" | "requesting" | "listening" | "processing" | "error";

// No-op fallback so we always call the same hook count (React rules)
const noopEvent = (_name: string, _cb: (e: any) => void) => {};

function useLuckyVoice(
  onTranscript: (text: string, isFinal: boolean) => void,
  onEnd: () => void
) {
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>("idle");
  const isListening = voiceStatus === "listening";

  // Always call the same function — real hook or no-op
  const eventFn = _rawSpeechEvent ?? noopEvent;

  // eslint-disable-next-line react-hooks/rules-of-hooks
  eventFn("result", (event: any) => {
    const transcript = event.results?.[0]?.transcript ?? "";
    if (transcript.trim()) {
      onTranscript(transcript, event.results?.[0]?.isFinal ?? false);
    }
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  eventFn("error", (event: any) => {
    const userFacingErrors: Record<string, string> = {
      "no-speech": "No speech was detected. Please try again.",
      "audio-capture": "Microphone could not be accessed.",
      "not-allowed": "Microphone permission was denied. Please enable it in Settings.",
      "network": "Network error during recognition. Please check your connection.",
      "service-not-allowed": "Speech recognition service is not available on this device.",
      "language-not-supported": "Language not supported. Make sure English is configured."
    };
    const msg =
      userFacingErrors[event.error] ??
      `Speech error: ${event.message || event.error}`;
    Alert.alert("🎙️ Voice Error", msg);
    setVoiceStatus("error");
  });

  // eslint-disable-next-line react-hooks/rules-of-hooks
  eventFn("end", () => {
    setVoiceStatus("idle");
    onEnd();
  });

  const startListening = useCallback(async () => {
    if (!VOICE_AVAILABLE) {
      Alert.alert(
        "🎙️ Voice Requires a Dev Build",
        "Speech recognition uses a native module that is not available in Expo Go.\n\nTo enable voice input, build the app with:\n  npx expo run:ios\nor create an EAS development build.",
        [{ text: "Got it", style: "default" }]
      );
      return;
    }

    setVoiceStatus("requesting");
    try {
      const { granted } = await SpeechModule.requestPermissionsAsync();
      if (!granted) {
        Alert.alert(
          "Microphone Access Required",
          "Lucky AI needs microphone and speech recognition permissions to transcribe your voice.\n\nPlease go to Settings → Privacy → Microphone to enable access.",
          [
            { text: "Cancel", style: "cancel" },
            {
              text: "Open Settings",
              onPress: () => {
                try {
                  const { Linking } = require("react-native");
                  Linking.openURL("app-settings:");
                } catch {}
              }
            }
          ]
        );
        setVoiceStatus("idle");
        return;
      }

      try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}

      SpeechModule.start({
        lang: "en-US",
        interimResults: true,
        maxAlternatives: 1,
        continuous: false,
        requiresOnDeviceRecognition: false,
        addsPunctuation: true
      });

      setVoiceStatus("listening");
    } catch (err: any) {
      console.error("Failed to start speech recognition:", err);
      Alert.alert("Voice Error", err?.message || "Failed to start speech recognition.");
      setVoiceStatus("error");
    }
  }, []);

  const stopListening = useCallback(() => {
    if (!VOICE_AVAILABLE) return;
    try {
      SpeechModule.stop();
      setVoiceStatus("processing");
    } catch {
      setVoiceStatus("idle");
    }
  }, []);

  return { voiceStatus, isListening, startListening, stopListening };
}

// ------------------------------------------------------------------
// MICROPHONE BUTTON
// ------------------------------------------------------------------
interface MicButtonProps {
  voiceStatus: VoiceStatus;
  onPress: () => void;
  disabled?: boolean;
}

function MicButton({ voiceStatus, onPress, disabled = false }: MicButtonProps) {
  const { themeDef, palette } = useTheme();
  const pulseScale = useSharedValue(1);
  const ringScale1 = useSharedValue(1);
  const ringOpacity1 = useSharedValue(0);
  const ringScale2 = useSharedValue(1);
  const ringOpacity2 = useSharedValue(0);

  const isActive = voiceStatus === "listening";
  const isProcessing = voiceStatus === "processing" || voiceStatus === "requesting";

  useEffect(() => {
    if (isActive) {
      pulseScale.value = withRepeat(
        withSequence(
          withSpring(1.15, { damping: 10, stiffness: 180 }),
          withSpring(1.0, { damping: 10, stiffness: 180 })
        ),
        -1,
        true
      );

      ringScale1.value = 1;
      ringOpacity1.value = 0.8;
      ringScale1.value = withRepeat(
        withTiming(1.7, { duration: 1300, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      ringOpacity1.value = withRepeat(
        withSequence(
          withTiming(0.8, { duration: 150 }),
          withTiming(0, { duration: 1150, easing: Easing.out(Easing.ease) })
        ),
        -1,
        false
      );

      ringScale2.value = 1;
      ringOpacity2.value = 0.55;
      ringScale2.value = withRepeat(
        withTiming(2.15, { duration: 1700, easing: Easing.out(Easing.ease) }),
        -1,
        false
      );
      ringOpacity2.value = withRepeat(
        withSequence(
          withTiming(0.55, { duration: 250 }),
          withTiming(0, { duration: 1450, easing: Easing.out(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      cancelAnimation(pulseScale);
      cancelAnimation(ringScale1);
      cancelAnimation(ringOpacity1);
      cancelAnimation(ringScale2);
      cancelAnimation(ringOpacity2);
      pulseScale.value = withSpring(1.0, { damping: 12, stiffness: 250 });
      ringScale1.value = 1;
      ringOpacity1.value = 0;
      ringScale2.value = 1;
      ringOpacity2.value = 0;
    }
  }, [isActive]);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }]
  }));

  const ring1Style = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale1.value }],
    opacity: ringOpacity1.value
  }));

  const ring2Style = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale2.value }],
    opacity: ringOpacity2.value
  }));

  const activeColor = "#EF4444";
  const glowColor = themeDef.accent;
  const bgColor = isActive
    ? `${activeColor}22`
    : isProcessing
    ? `${palette.accent}22`
    : palette.surfaceAlt;

  const borderColor = isActive
    ? activeColor
    : isProcessing
    ? palette.accent
    : palette.border;

  const iconColor = isActive
    ? activeColor
    : isProcessing
    ? palette.accent
    : palette.textMuted;

  return (
    <View style={{ alignItems: "center", justifyContent: "center", width: 50, height: 50 }}>
      {/* Outer Glowing Pulsing Rings when voice recognition is active */}
      {isActive && (
        <>
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                width: 44,
                height: 44,
                borderRadius: 22,
                borderWidth: 2,
                borderColor: activeColor,
                backgroundColor: `${activeColor}15`
              },
              ring1Style
            ]}
          />
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: "absolute",
                width: 44,
                height: 44,
                borderRadius: 22,
                borderWidth: 1.5,
                borderColor: glowColor,
                backgroundColor: `${glowColor}10`
              },
              ring2Style
            ]}
          />
        </>
      )}

      <Animated.View style={pulseStyle}>
        <Pressable
          onPress={onPress}
          disabled={disabled}
          accessibilityLabel={isActive ? "Stop voice input" : "Start voice input"}
          style={({ pressed }) => ({
            width: 44,
            height: 44,
            borderRadius: 22,
            backgroundColor: bgColor,
            borderWidth: 1.5,
            borderColor,
            alignItems: "center",
            justifyContent: "center",
            shadowColor: isActive ? activeColor : "transparent",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: isActive ? 0.6 : 0,
            shadowRadius: 10,
            elevation: isActive ? 5 : 0,
            opacity: pressed || disabled ? 0.65 : 1
          })}
        >
          {isProcessing ? (
            <ActivityIndicator size="small" color={palette.accent} />
          ) : isActive ? (
            <Square size={16} color={iconColor} fill={iconColor} />
          ) : (
            <Mic size={18} color={iconColor} />
          )}
        </Pressable>
      </Animated.View>
    </View>
  );
}

// ------------------------------------------------------------------
// VOICE STATUS BANNER
// ------------------------------------------------------------------
interface VoiceBannerProps {
  voiceStatus: VoiceStatus;
}

function VoiceBanner({ voiceStatus }: VoiceBannerProps) {
  const palette = useSettingsStore((s) => s.palette);
  const dotOpacity = useSharedValue(1);

  useEffect(() => {
    if (voiceStatus === "listening") {
      dotOpacity.value = withRepeat(
        withSequence(
          withSpring(0.2, { damping: 10 }),
          withSpring(1.0, { damping: 10 })
        ),
        -1,
        true
      );
    } else {
      cancelAnimation(dotOpacity);
      dotOpacity.value = 1;
    }
  }, [voiceStatus]);

  const dotStyle = useAnimatedStyle(() => ({ opacity: dotOpacity.value }));

  if (voiceStatus === "idle" || voiceStatus === "error") return null;

  const label =
    voiceStatus === "requesting" ? "Requesting microphone access..." :
    voiceStatus === "processing" ? "Processing your voice..." :
    "Listening... tap to stop";

  const bannerColor = voiceStatus === "listening" ? "#EF4444" : palette.accent;

  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        paddingVertical: 6,
        paddingHorizontal: 16,
        backgroundColor: `${bannerColor}15`,
        borderTopWidth: 1,
        borderTopColor: `${bannerColor}30`
      }}
    >
      <Animated.View
        style={[
          { width: 7, height: 7, borderRadius: 4, backgroundColor: bannerColor },
          dotStyle
        ]}
      />
      <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: bannerColor }}>
        {label}
      </Text>
    </View>
  );
}

// ------------------------------------------------------------------
// MAIN MODAL COMPONENT
// ------------------------------------------------------------------
interface AIAssistantModalProps {
  visible: boolean;
  onClose: () => void;
  initialPrompt?: string;
}

export default function AIAssistantModal({
  visible,
  onClose,
  initialPrompt
}: AIAssistantModalProps) {
  const { themeDef, palette, triggerCelebration } = useTheme();
  const currency = useSettingsStore((s) => s.currencySymbol);
  const geminiApiKey = useSettingsStore((s) => s.geminiApiKey);
  const geminiModel = useSettingsStore((s) => s.geminiModel);
  const setStoreGeminiApiKey = useSettingsStore((s) => s.setGeminiApiKey);
  const setStoreGeminiModel = useSettingsStore((s) => s.setGeminiModel);

  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [currentSuggestions, setCurrentSuggestions] = useState<string[]>([
    "Log a $20 game",
    "I have 4000 this month my rent is 2400",
    "Show my net profit",
    "Explain Granville strategy"
  ]);

  const [geminiConfigVisible, setGeminiConfigVisible] = useState(false);
  const [tempApiKey, setTempApiKey] = useState("");
  const [tempModel, setTempModel] = useState("gemini-2.5-flash");
  const [testingGemini, setTestingGemini] = useState(false);
  const [geminiTestStatus, setGeminiTestStatus] = useState<GeminiTestResult | null>(null);
  const [showApiKeyText, setShowApiKeyText] = useState(false);

  const scrollViewRef = useRef<ScrollView>(null);
  const inputRef = useRef<TextInput>(null);
  const pendingAutoSend = useRef(false);

  const handleTestGeminiKey = async () => {
    if (!tempApiKey.trim()) {
      Alert.alert("API Key Required", "Please enter a Gemini API Key to test.");
      return;
    }
    setTestingGemini(true);
    setGeminiTestStatus(null);
    try {
      const res = await testGeminiConnection(tempApiKey.trim(), tempModel);
      setGeminiTestStatus(res);
      if (res.success) {
        try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
      } else {
        try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); } catch {}
      }
    } catch (err: any) {
      setGeminiTestStatus({
        success: false,
        model: tempModel,
        message: err?.message || "Failed to test connection",
        error: err?.message
      });
    } finally {
      setTestingGemini(false);
    }
  };

  const handleSaveGeminiKey = async () => {
    try {
      await setStoreGeminiApiKey(tempApiKey.trim());
      await setStoreGeminiModel(tempModel);
      try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
      setGeminiConfigVisible(false);
      Alert.alert(
        "✨ Gemini Configured",
        tempApiKey.trim()
          ? "Lucky AI is now powered by Google Gemini 2.5 Flash!"
          : "Switched to Lucky AI offline engine."
      );
    } catch (err: any) {
      Alert.alert("Save Failed", err?.message || "Could not save Gemini configuration.");
    }
  };

  const handleOpenExternalProvider = useCallback(async (url: string) => {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      await Linking.openURL(url);
    } catch (err: any) {
      console.warn("Could not open external URL:", err);
      Alert.alert("Open URL", `Could not launch browser: ${err?.message || url}`);
    }
  }, []);

  const handleCopyPrompt = useCallback(async (text: string, msgId: string) => {
    try {
      await Clipboard.setStringAsync(text);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setCopiedMessageId(msgId);
      setTimeout(() => {
        setCopiedMessageId((curr) => (curr === msgId ? null : curr));
      }, 2500);
    } catch (err) {
      console.warn("Clipboard copy failed:", err);
    }
  }, []);

  const handleVoiceTranscript = useCallback(
    (text: string, isFinal: boolean) => {
      setInputText(text);
      if (isFinal) {
        pendingAutoSend.current = true;
      }
    },
    []
  );

  const handleVoiceEnd = useCallback(() => {
    if (pendingAutoSend.current) {
      pendingAutoSend.current = false;
      setTimeout(() => {
        setInputText((current) => {
          const trimmed = current.trim();
          if (trimmed.length > 0) {
            handleSend(trimmed);
          }
          return current;
        });
      }, 150);
    }
  }, []);

  const { voiceStatus, isListening, startListening, stopListening } = useLuckyVoice(
    handleVoiceTranscript,
    handleVoiceEnd
  );

  const handleMicToggle = () => {
    if (isListening || voiceStatus === "processing") {
      stopListening();
    } else {
      setInputText("");
      pendingAutoSend.current = false;
      startListening();
    }
  };

  useEffect(() => {
    if (visible) {
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages, visible, isLoading]);

  useEffect(() => {
    if (visible && initialPrompt && initialPrompt.trim().length > 0) {
      handleSend(initialPrompt.trim());
    }
  }, [visible, initialPrompt]);

  useEffect(() => {
    if (!visible && VOICE_AVAILABLE && (isListening || voiceStatus === "processing")) {
      try { SpeechModule.stop(); } catch {}
    }
  }, [visible]);

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend ?? inputText).trim();
    if (!query || isLoading) return;

    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);

    try {
      const response: AIResponse = await sendMessageToLuckyAI(query, messages);

      const assistantMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "assistant",
        text: response.text,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        toolExecution: response.toolCall
          ? {
              toolName: response.toolCall.name,
              success: response.toolCall.result.success,
              data: response.toolCall.result.data
            }
          : undefined,
        externalReferral: response.externalReferral,
        isError: response.isError
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (response.suggestedReplies && response.suggestedReplies.length > 0) {
        setCurrentSuggestions(response.suggestedReplies);
      }

      if (response.toolCall?.name === "logBingoSession" && response.toolCall.result.success) {
        const gameData = response.toolCall.result.data;
        if (gameData && (Number(gameData.winnings) || 0) > (Number(gameData.buyIn) || 0)) {
          triggerCelebration(100);
        } else {
          try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
        }
      } else if (response.toolCall?.result.success) {
        try { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
      }
    } catch (err: any) {
      console.error("Assistant chat error:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: "assistant",
          text: `⚠️ Network error: ${err?.message || "Failed to reach Lucky AI service"}. Your bingo data is intact. Please try again in a moment.`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          isError: true
        }
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetChat = () => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
    setMessages([INITIAL_MESSAGE]);
    setInputText("");
  };

  // Use insets directly so the header paddingTop is always exactly the
  // status-bar / notch height — works correctly inside a full-screen Modal.
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      {/* SafeAreaView handles bottom inset only; top is handled manually below */}
      <SafeAreaView
        style={{ flex: 1, backgroundColor: palette.background }}
        edges={["bottom"]}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {/* ── Animated Gradient Header ── */}
          <AnimatedGradientHeader
            style={{
              paddingTop: insets.top + 10,
              paddingBottom: 14,
              paddingHorizontal: 16
            }}
            leftElement={
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 19,
                    backgroundColor: palette.accentSoft,
                    borderWidth: 1,
                    borderColor: palette.accent,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <Sparkles size={20} color={palette.accent} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text
                      style={{ fontFamily: "Baloo2_700Bold", fontSize: 22, color: palette.textPrimary }}
                    >
                      Lucky AI
                    </Text>
                    <View
                      style={{
                        backgroundColor: `${palette.success}22`,
                        borderColor: palette.success,
                        borderWidth: 1,
                        borderRadius: 10,
                        paddingHorizontal: 6,
                        paddingVertical: 1
                      }}
                    >
                      <Text
                        style={{
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 9,
                          color: palette.success,
                          textTransform: "uppercase"
                        }}
                      >
                        Online
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => {
                        setTempApiKey(geminiApiKey || "");
                        setTempModel(geminiModel || "gemini-2.5-flash");
                        setGeminiTestStatus(null);
                        setGeminiConfigVisible(true);
                      }}
                      style={({ pressed }) => ({
                        backgroundColor: geminiApiKey ? `${palette.accent}25` : `${palette.surfaceAlt}E0`,
                        borderColor: geminiApiKey ? palette.accent : palette.border,
                        borderWidth: 1,
                        borderRadius: 10,
                        paddingHorizontal: 7,
                        paddingVertical: 1,
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 3,
                        opacity: pressed ? 0.75 : 1
                      })}
                    >
                      <Sparkles size={10} color={geminiApiKey ? palette.accent : palette.textMuted} />
                      <Text
                        style={{
                          fontFamily: "Inter_700Bold",
                          fontSize: 9,
                          color: geminiApiKey ? palette.accent : palette.textMuted
                        }}
                      >
                        {geminiApiKey ? "Gemini 2.5 Flash" : "Gemini Mode"}
                      </Text>
                    </Pressable>
                  </View>
                  <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                    {VOICE_AVAILABLE ? "Voice · Text · Bingo, Finance & Mindset" : "Text · Bingo, Finance & Mindset"}
                  </Text>
                </View>
              </View>
            }
            rightElement={
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Pressable
                  onPress={handleResetChat}
                  style={({ pressed }) => ({
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: "rgba(255, 255, 255, 0.08)",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.6 : 1
                  })}
                  accessibilityLabel="Reset conversation"
                >
                  <RotateCcw size={16} color={palette.textMuted} />
                </Pressable>

                <Pressable
                  onPress={() => {
                    if (isListening) stopListening();
                    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
                    onClose();
                  }}
                  style={({ pressed }) => ({
                    width: 36,
                    height: 36,
                    borderRadius: 18,
                    backgroundColor: "rgba(255, 255, 255, 0.10)",
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.6 : 1
                  })}
                  accessibilityLabel="Close assistant"
                >
                  <X size={18} color="#9CA3AF" />
                </Pressable>
              </View>
            }
          />

          {/* Quick Suggestion Chips */}
          <View
            style={{
              paddingVertical: 10,
              borderBottomWidth: 1,
              borderBottomColor: palette.border,
              backgroundColor: palette.background
            }}
          >
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
            >
              {SUGGESTION_CHIPS.map((chip, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => handleSend(chip.prompt)}
                  disabled={isLoading || isListening}
                  style={({ pressed }) => ({
                    backgroundColor: palette.surfaceAlt,
                    borderColor: palette.border,
                    borderWidth: 1,
                    borderRadius: 16,
                    paddingVertical: 6,
                    paddingHorizontal: 12,
                    opacity: pressed || isLoading || isListening ? 0.55 : 1
                  })}
                >
                  <Text
                    style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textSecondary }}
                  >
                    {chip.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Message List */}
          <ScrollView
            ref={scrollViewRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 24 }}
            keyboardShouldPersistTaps="handled"
          >
            {messages.map((msg) => {
              const isUser = msg.sender === "user";
              return (
                <Animated.View
                  key={msg.id}
                  entering={FadeInDown.duration(260)}
                  style={{ alignSelf: isUser ? "flex-end" : "flex-start", maxWidth: "88%", gap: 4 }}
                >
                  <View
                    style={{
                      backgroundColor: isUser ? palette.accent : palette.surface,
                      borderRadius: 18,
                      borderTopRightRadius: isUser ? 4 : 18,
                      borderTopLeftRadius: isUser ? 18 : 4,
                      paddingHorizontal: 16,
                      paddingVertical: 12,
                      borderWidth: isUser ? 0 : 1,
                      borderColor: msg.isError ? palette.danger : palette.border,
                      shadowColor: "#000",
                      shadowOffset: { width: 0, height: 2 },
                      shadowOpacity: 0.1,
                      shadowRadius: 4,
                      elevation: 2
                    }}
                  >
                    {msg.isError && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 6 }}>
                        <View
                          style={{ width: 3, height: 12, borderRadius: 2, backgroundColor: palette.danger }}
                        />
                        <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.danger }}>
                          Error
                        </Text>
                      </View>
                    )}

                    <Text
                      style={{
                        fontFamily: "Inter_400Regular",
                        fontSize: 14,
                        lineHeight: 20,
                        color: isUser ? "#0F0A18" : palette.textPrimary
                      }}
                    >
                      {msg.text}
                    </Text>

                    {msg.toolExecution?.toolName === "logBingoSession" &&
                      msg.toolExecution.data && (
                        <View
                          style={{
                            marginTop: 10,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: palette.surfaceAlt,
                            borderWidth: 1,
                            borderColor: palette.border,
                            gap: 6
                          }}
                        >
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                            <CheckCircle2 size={16} color={palette.success} />
                            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                              Logged to SQLite & Cloud Sync
                            </Text>
                          </View>
                          {[
                            ["Location", msg.toolExecution.data.location, palette.textPrimary],
                            ["Game Type", msg.toolExecution.data.gameType, palette.accent],
                            [
                              "Buy-In / Won",
                              `${formatCurrency(msg.toolExecution.data.buyIn, currency)} / ${formatCurrency(msg.toolExecution.data.winnings, currency)}`,
                              palette.textPrimary
                            ]
                          ].map(([label, value, color]) => (
                            <View
                              key={label as string}
                              style={{
                                flexDirection: "row",
                                justifyContent: "space-between",
                                borderTopWidth: 1,
                                borderTopColor: palette.border,
                                paddingTop: 5
                              }}
                            >
                              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                                {label}:
                              </Text>
                              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: color as string }}>
                                {value}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}

                    {msg.toolExecution?.toolName === "updateSessionLocation" &&
                      msg.toolExecution.data && (
                        <View
                          style={{
                            marginTop: 10,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: palette.surfaceAlt,
                            borderWidth: 1,
                            borderColor: palette.border,
                            gap: 6
                          }}
                        >
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                            <MapPin size={16} color={palette.accent} />
                            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                              Venue Recorded in Journal
                            </Text>
                          </View>
                          <View
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                              borderTopWidth: 1,
                              borderTopColor: palette.border,
                              paddingTop: 5
                            }}
                          >
                            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                              Location:
                            </Text>
                            <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.accent }}>
                              {msg.toolExecution.data.location}
                            </Text>
                          </View>
                        </View>
                      )}

                    {msg.toolExecution?.toolName === "toggleDailyNotifications" &&
                      msg.toolExecution.data && (
                        <View
                          style={{
                            marginTop: 10,
                            padding: 12,
                            borderRadius: 12,
                            backgroundColor: palette.surfaceAlt,
                            borderWidth: 1,
                            borderColor: palette.border,
                            gap: 6
                          }}
                        >
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                            <Bell size={16} color={palette.accent} />
                            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                              Local Notification Engine
                            </Text>
                          </View>
                          <View
                            style={{
                              flexDirection: "row",
                              justifyContent: "space-between",
                              borderTopWidth: 1,
                              borderTopColor: palette.border,
                              paddingTop: 5
                            }}
                          >
                            <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                              Status:
                            </Text>
                            <Text
                              style={{
                                fontFamily: "Inter_600SemiBold",
                                fontSize: 12,
                                color: msg.toolExecution.data.enabled ? palette.success : palette.textMuted
                              }}
                            >
                              {msg.toolExecution.data.enabled ? "Active 🔔" : "Off 🔕"}
                            </Text>
                          </View>
                          {msg.toolExecution.data.enabled && (
                            <>
                              <View
                                style={{
                                  flexDirection: "row",
                                  justifyContent: "space-between",
                                  borderTopWidth: 1,
                                  borderTopColor: palette.border,
                                  paddingTop: 5
                                }}
                              >
                                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                                  Scheduled Time:
                                </Text>
                                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.accent }}>
                                  {formatNotificationTime(msg.toolExecution.data.hour, msg.toolExecution.data.minute)}
                                </Text>
                              </View>
                              <View
                                style={{
                                  flexDirection: "row",
                                  justifyContent: "space-between",
                                  borderTopWidth: 1,
                                  borderTopColor: palette.border,
                                  paddingTop: 5
                                }}
                              >
                                <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                                  Categories:
                                </Text>
                                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textPrimary }}>
                                  {(msg.toolExecution.data.categories || []).join(", ") || "Quotes, Books, Videos"}
                                </Text>
                              </View>
                            </>
                          )}
                        </View>
                      )}

                    {msg.toolExecution?.toolName === "calculateBudgetAndBankroll" &&
                      msg.toolExecution.data &&
                      msg.toolExecution.data.income > 0 && (
                        <View
                          style={{
                            marginTop: 10,
                            padding: 12,
                            borderRadius: 14,
                            backgroundColor: palette.surfaceAlt,
                            borderWidth: 1,
                            borderColor: `${palette.accent}45`,
                            gap: 8
                          }}
                        >
                          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                              <TrendingUp size={15} color={palette.accent} />
                              <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                                Budget & Bankroll Snapshot
                              </Text>
                            </View>
                            <View
                              style={{
                                backgroundColor: `${palette.success}20`,
                                paddingHorizontal: 7,
                                paddingVertical: 2,
                                borderRadius: 8
                              }}
                            >
                              <Text style={{ fontFamily: "Inter_700Bold", fontSize: 10, color: palette.success }}>
                                SECURED 🛡️
                              </Text>
                            </View>
                          </View>

                          {[
                            ["Total Monthly Income", formatCurrency(msg.toolExecution.data.income, currency), palette.textPrimary],
                            ["Rent / Housing", `-${formatCurrency(msg.toolExecution.data.rent, currency)}`, palette.danger],
                            ["Money on the Side (Vault)", `+${formatCurrency(msg.toolExecution.data.moneyOnTheSideSavings, currency)}`, palette.accent],
                            ["Living Expenses Buffer", formatCurrency(msg.toolExecution.data.livingBuffer, currency), palette.textSecondary],
                            ["Safe Monthly Bingo Play", formatCurrency(msg.toolExecution.data.monthlyBingoBankroll, currency), palette.success],
                            ["Per-Session Play Limit (4x/mo)", `${formatCurrency(msg.toolExecution.data.perSessionWeekly, currency)} / session`, palette.accent]
                          ].map(([label, val, col]) => (
                            <View
                              key={label as string}
                              style={{
                                flexDirection: "row",
                                justifyContent: "space-between",
                                borderTopWidth: 1,
                                borderTopColor: palette.border,
                                paddingTop: 5
                              }}
                            >
                              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textMuted }}>
                                {label}:
                              </Text>
                              <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: col as string }}>
                                {val}
                              </Text>
                            </View>
                          ))}
                        </View>
                      )}

                    {msg.externalReferral && (
                      <View
                        style={{
                          marginTop: 10,
                          padding: 12,
                          borderRadius: 14,
                          backgroundColor: `${palette.surfaceAlt}F0`,
                          borderWidth: 1,
                          borderColor: `${palette.accent}35`,
                          gap: 10
                        }}
                      >
                        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flex: 1 }}>
                            <ExternalLink size={15} color={palette.accent} />
                            <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 13, color: palette.textPrimary }}>
                              External AI Model Referral
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleCopyPrompt(msg.externalReferral!.prompt, msg.id)}
                            style={({ pressed }) => ({
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 4,
                              backgroundColor: palette.surface,
                              borderWidth: 1,
                              borderColor: copiedMessageId === msg.id ? palette.success : palette.border,
                              paddingVertical: 3,
                              paddingHorizontal: 8,
                              borderRadius: 10,
                              opacity: pressed ? 0.7 : 1
                            })}
                          >
                            {copiedMessageId === msg.id ? (
                              <>
                                <Check size={12} color={palette.success} />
                                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.success }}>
                                  Copied!
                                </Text>
                              </>
                            ) : (
                              <>
                                <Copy size={12} color={palette.textMuted} />
                                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.textMuted }}>
                                  Copy Prompt
                                </Text>
                              </>
                            )}
                          </Pressable>
                        </View>

                        <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textSecondary, lineHeight: 17 }}>
                          Launch or copy this query into frontier AI platforms for deep reasoning or alternative perspectives:
                        </Text>

                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                          {msg.externalReferral.providers.map((provider) => (
                            <Pressable
                              key={provider.name}
                              onPress={() => handleOpenExternalProvider(provider.url)}
                              style={({ pressed }) => ({
                                flexDirection: "row",
                                alignItems: "center",
                                gap: 6,
                                backgroundColor: palette.surface,
                                borderColor: `${provider.color}55`,
                                borderWidth: 1.2,
                                borderRadius: 12,
                                paddingVertical: 6,
                                paddingHorizontal: 10,
                                opacity: pressed ? 0.75 : 1
                              })}
                            >
                              <View
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: 4,
                                  backgroundColor: provider.color
                                }}
                              />
                              <Text style={{ fontFamily: "Inter_700Bold", fontSize: 12, color: palette.textPrimary }}>
                                {provider.name}
                              </Text>
                              <ArrowUpRight size={12} color={palette.textMuted} />
                            </Pressable>
                          ))}
                        </View>
                      </View>
                    )}
                  </View>

                  <Text
                    style={{
                      fontFamily: "Inter_400Regular",
                      fontSize: 10,
                      color: palette.textMuted,
                      alignSelf: isUser ? "flex-end" : "flex-start",
                      paddingHorizontal: 4
                    }}
                  >
                    {msg.timestamp}
                    {isUser && voiceStatus !== "idle" ? "  🎙️" : ""}
                  </Text>
                </Animated.View>
              );
            })}

            {isLoading && (
              <View
                style={{
                  alignSelf: "flex-start",
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  backgroundColor: palette.surface,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 16,
                  borderWidth: 1,
                  borderColor: palette.border
                }}
              >
                <ActivityIndicator size="small" color={palette.accent} />
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                  Lucky AI is thinking...
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Dynamic Interactive Suggested Replies Strip */}
          {currentSuggestions.length > 0 && !isLoading && (
            <View
              style={{
                paddingVertical: 7,
                backgroundColor: palette.surface,
                borderTopWidth: 1,
                borderTopColor: palette.border
              }}
            >
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ paddingHorizontal: 12, gap: 8 }}
                keyboardShouldPersistTaps="handled"
              >
                {currentSuggestions.map((reply, idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => handleSend(reply)}
                    disabled={isLoading || isListening}
                    style={({ pressed }) => ({
                      backgroundColor: `${palette.accent}18`,
                      borderColor: `${palette.accent}45`,
                      borderWidth: 1,
                      borderRadius: 14,
                      paddingVertical: 6,
                      paddingHorizontal: 12,
                      opacity: pressed ? 0.7 : 1
                    })}
                  >
                    <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.accent }}>
                      {reply}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          {/* Voice Status Banner */}
          <VoiceBanner voiceStatus={voiceStatus} />

          {/* Chat Input Bar */}
          <View
            style={{
              paddingHorizontal: 12,
              paddingVertical: 10,
              backgroundColor: palette.surface,
              borderTopWidth: voiceStatus === "idle" ? 1 : 0,
              borderTopColor: palette.border,
              flexDirection: "row",
              alignItems: "center",
              gap: 8
            }}
          >
            <MicButton
              voiceStatus={voiceStatus}
              onPress={handleMicToggle}
              disabled={isLoading}
            />

            <TextInput
              ref={inputRef}
              style={{
                flex: 1,
                backgroundColor: isListening ? "#EF444412" : palette.surfaceAlt,
                borderWidth: 1.5,
                borderColor: isListening
                  ? "#EF4444"
                  : inputText.length > 0
                  ? palette.accent
                  : palette.border,
                borderRadius: 22,
                paddingHorizontal: 16,
                paddingVertical: 10,
                color: palette.textPrimary,
                fontFamily: "Inter_400Regular",
                fontSize: 14,
                maxHeight: 100
              }}
              placeholder={
                isListening
                  ? "🎙️ Listening — speak now..."
                  : voiceStatus === "processing"
                  ? "Processing your voice..."
                  : "Ask Lucky AI or log a session..."
              }
              placeholderTextColor={isListening ? "#EF4444" : palette.textMuted}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
              editable={!isLoading && !isListening}
              multiline
            />

            <Pressable
              onPress={() => handleSend()}
              disabled={isLoading || inputText.trim().length === 0 || isListening}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor:
                  inputText.trim().length > 0 && !isLoading && !isListening
                    ? palette.accent
                    : palette.surfaceAlt,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.8 : 1,
                borderWidth: 1,
                borderColor:
                  inputText.trim().length > 0 && !isLoading && !isListening
                    ? palette.accent
                    : palette.border
              })}
              accessibilityLabel="Send message"
            >
              <Send
                size={18}
                color={
                  inputText.trim().length > 0 && !isLoading && !isListening
                    ? "#0F0A18"
                    : palette.textMuted
                }
              />
            </Pressable>
          </View>
        </KeyboardAvoidingView>

        {/* ── Google Gemini Configuration Sheet Modal ── */}
        <Modal
          visible={geminiConfigVisible}
          transparent
          animationType="fade"
          onRequestClose={() => setGeminiConfigVisible(false)}
        >
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{
              flex: 1,
              backgroundColor: "rgba(0, 0, 0, 0.75)",
              justifyContent: "center",
              padding: 20
            }}
          >
            <View
              style={{
                backgroundColor: palette.surface,
                borderRadius: 24,
                padding: 22,
                borderWidth: 1.5,
                borderColor: palette.accent,
                gap: 16,
                shadowColor: palette.accent,
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 8
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 18,
                      backgroundColor: `${palette.accent}25`,
                      alignItems: "center",
                      justifyContent: "center",
                      borderWidth: 1,
                      borderColor: palette.accent
                    }}
                  >
                    <Sparkles size={18} color={palette.accent} />
                  </View>
                  <View>
                    <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 18, color: palette.textPrimary }}>
                      Google Gemini AI
                    </Text>
                    <Text style={{ fontFamily: "Inter_400Regular", fontSize: 11, color: palette.textMuted }}>
                      Free Google AI Studio Key
                    </Text>
                  </View>
                </View>

                <Pressable
                  onPress={() => setGeminiConfigVisible(false)}
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 16,
                    backgroundColor: palette.surfaceAlt,
                    alignItems: "center",
                    justifyContent: "center"
                  }}
                >
                  <X size={16} color={palette.textMuted} />
                </Pressable>
              </View>

              <Text style={{ fontFamily: "Inter_400Regular", fontSize: 12, color: palette.textSecondary, lineHeight: 18 }}>
                Power Lucky AI with Google's state-of-the-art Gemini 2.5 Flash model for natural conversational reasoning, intelligent game logging, venue deduction, and personalized budgeting.
              </Text>

              {/* Model Selector */}
              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                  GEMINI MODEL
                </Text>
                <View style={{ flexDirection: "row", gap: 8 }}>
                  {[
                    { id: "gemini-2.5-flash", label: "Gemini 2.5 Flash ⚡" },
                    { id: "gemini-1.5-flash", label: "Gemini 1.5 Flash" }
                  ].map((m) => {
                    const isSel = tempModel === m.id;
                    return (
                      <Pressable
                        key={m.id}
                        onPress={() => setTempModel(m.id)}
                        style={{
                          flex: 1,
                          paddingVertical: 8,
                          paddingHorizontal: 10,
                          borderRadius: 12,
                          backgroundColor: isSel ? `${palette.accent}20` : palette.surfaceAlt,
                          borderWidth: 1,
                          borderColor: isSel ? palette.accent : palette.border,
                          alignItems: "center"
                        }}
                      >
                        <Text
                          style={{
                            fontFamily: "Inter_600SemiBold",
                            fontSize: 11,
                            color: isSel ? palette.accent : palette.textSecondary
                          }}
                        >
                          {m.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* API Key Input */}
              <View style={{ gap: 6 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 12, color: palette.textMuted }}>
                    GEMINI API KEY
                  </Text>
                  <Pressable
                    onPress={() => Linking.openURL("https://aistudio.google.com/app/apikey")}
                    style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
                  >
                    <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 11, color: palette.accent }}>
                      Get Free Key ↗
                    </Text>
                  </Pressable>
                </View>

                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: palette.surfaceAlt,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: palette.border,
                    paddingHorizontal: 12
                  }}
                >
                  <Key size={16} color={palette.textMuted} style={{ marginRight: 8 }} />
                  <TextInput
                    style={{
                      flex: 1,
                      fontFamily: "Inter_400Regular",
                      fontSize: 13,
                      color: palette.textPrimary,
                      paddingVertical: 10
                    }}
                    placeholder="AIzaSy..."
                    placeholderTextColor={palette.textMuted}
                    value={tempApiKey}
                    onChangeText={setTempApiKey}
                    secureTextEntry={!showApiKeyText}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <Pressable onPress={() => setShowApiKeyText(!showApiKeyText)} style={{ padding: 4 }}>
                    {showApiKeyText ? <EyeOff size={16} color={palette.textMuted} /> : <Eye size={16} color={palette.textMuted} />}
                  </Pressable>
                </View>
              </View>

              {/* Test Status Banner */}
              {geminiTestStatus && (
                <View
                  style={{
                    backgroundColor: geminiTestStatus.success ? `${palette.success}18` : `${palette.danger}18`,
                    borderColor: geminiTestStatus.success ? palette.success : palette.danger,
                    borderWidth: 1,
                    borderRadius: 12,
                    padding: 10
                  }}
                >
                  <Text
                    style={{
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 12,
                      color: geminiTestStatus.success ? palette.success : palette.danger
                    }}
                  >
                    {geminiTestStatus.message}
                  </Text>
                </View>
              )}

              {/* Action Buttons */}
              <View style={{ flexDirection: "row", gap: 10, marginTop: 4 }}>
                <Pressable
                  onPress={handleTestGeminiKey}
                  disabled={testingGemini}
                  style={({ pressed }) => ({
                    flex: 1,
                    backgroundColor: palette.surfaceAlt,
                    borderWidth: 1,
                    borderColor: palette.border,
                    paddingVertical: 12,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed || testingGemini ? 0.7 : 1
                  })}
                >
                  {testingGemini ? (
                    <ActivityIndicator size="small" color={palette.accent} />
                  ) : (
                    <Text style={{ fontFamily: "Inter_600SemiBold", fontSize: 13, color: palette.textPrimary }}>
                      Test Connection
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={handleSaveGeminiKey}
                  style={({ pressed }) => ({
                    flex: 1,
                    backgroundColor: palette.accent,
                    paddingVertical: 12,
                    borderRadius: 14,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.8 : 1
                  })}
                >
                  <Text style={{ fontFamily: "Inter_700Bold", fontSize: 13, color: "#0F0A18" }}>
                    Save & Apply
                  </Text>
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      </SafeAreaView>
    </Modal>
  );
}

// ------------------------------------------------------------------
// FLOATING ACTION BUTTON
// ------------------------------------------------------------------
interface LuckyAIFloatingButtonProps {
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}

export function LuckyAIFloatingButton({ onPress, style }: LuckyAIFloatingButtonProps) {
  const palette = useSettingsStore((s) => s.palette);
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }]
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.92, { damping: 15, stiffness: 300 });
  };
  const handlePressOut = () => {
    scale.value = withSpring(1.0, { damping: 12, stiffness: 250 });
  };
  const handlePress = () => {
    try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); } catch {}
    onPress();
  };

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          bottom: 24,
          right: 20,
          zIndex: 999,
          shadowColor: palette.accent,
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.45,
          shadowRadius: 10,
          elevation: 6
        },
        animatedStyle,
        style
      ]}
    >
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: palette.surface,
          paddingVertical: 12,
          paddingHorizontal: 16,
          borderRadius: 28,
          borderWidth: 1.5,
          borderColor: palette.accent
        }}
        accessibilityLabel="Open Lucky AI Assistant"
      >
        <Sparkles size={18} color={palette.accent} />
        <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 14, color: palette.textPrimary }}>
          Lucky AI
        </Text>
      </Pressable>
    </Animated.View>
  );
}

// ------------------------------------------------------------------
// HEADER BUTTON
// ------------------------------------------------------------------
interface LuckyAIHeaderButtonProps {
  onPress: () => void;
  compact?: boolean;
}

export function LuckyAIHeaderButton({ onPress, compact = false }: LuckyAIHeaderButtonProps) {
  const palette = useSettingsStore((s) => s.palette);

  return (
    <Pressable
      onPress={() => {
        try { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); } catch {}
        onPress();
      }}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        width: compact ? 36 : undefined,
        height: compact ? 36 : undefined,
        backgroundColor: "rgba(16, 185, 129, 0.15)",
        borderColor: palette.accent,
        borderWidth: 1.5,
        borderRadius: 18,
        paddingVertical: compact ? 0 : 5,
        paddingHorizontal: compact ? 0 : 10,
        opacity: pressed ? 0.7 : 1
      })}
      accessibilityLabel="Open Lucky AI"
    >
      <Sparkles size={compact ? 18 : 14} color={palette.accent} />
      {!compact && (
        <Text style={{ fontFamily: "Baloo2_700Bold", fontSize: 12, color: palette.accent }}>
          Lucky AI
        </Text>
      )}
    </Pressable>
  );
}
