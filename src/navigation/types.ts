export type MainTabsParamList = {
  Dashboard: undefined;
  Calendar: undefined;
  History: undefined;
  Statistics: undefined;
  MyLuckySymbol: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  // Auth Stack
  Welcome: undefined;
  Auth: { initialMode?: "login" | "register" } | undefined;

  // App Stack
  MainTabs: undefined;
  LogGame: { gameId?: string } | undefined;
  GameDetail: { gameId: string };
  StatsScreen: undefined;
  Stats: undefined;
  CalendarChallenge: undefined;
  MyLuckySymbol: undefined;
  Achievements: undefined;
};


