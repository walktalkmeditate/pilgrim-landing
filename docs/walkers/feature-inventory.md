# Walker feature inventory

Every feature a walker chapter may name (`scripts/walkers/features.mjs`),
checked against both apps.

- `pilgrim-ios` at `b76e640`
- `pilgrim-android` at `4ba28c61`
- Android labels were grepped in `app/src/main/res/values/strings.xml` and the
  Kotlin sources. Where no label was found the cell says "not found in
  strings.xml". A chapter must not quote a label from a cell that says so.

Platform differences that apply everywhere:

- Live Activity (iOS) is an ongoing notification on Android
  (`walk_notification_channel_description`: "Ongoing notification while a walk
  is being recorded.").
- The widget is a Glance widget on Android (`widget/PilgrimWidget.kt`),
  described as "A quiet mantra for your walk." (`widget_description`). It shows
  a mantra from `widget_mantras`.
- Weather on Android comes from Open-Meteo (`about_data_sources_weather_link`).
- Transcription on iOS is WhisperKit (`Pilgrim/Models/TranscriptionService.swift`).
  A whisper.cpp reference was not found in `app/src/main` or `app/build.gradle.kts`
  by grep, so the Android engine is not asserted here.

| id | iOS | Android | Differs |
| --- | --- | --- | --- |
| mode-wander | "Wander", "walk · talk · meditate" | `path_button_wander` "Wander", `path_mode_wander_subtitle` "walk · talk · meditate" | none found |
| mode-honor-shared | `Pilgrim/Scenes/Honor/`, `Models/Honor/HonorLink.swift` | `honor_ways_shared_header` "Shared with you", `honor_link_*` | iOS label "Honor" is shown in the mode picker; Android subtitle `path_mode_honor_subtitle` "walk in their steps", button `path_button_together` "Walk Together" |
| mode-honor-again | `Scenes/Honor/HonorWaysSheet.swift` | `honor_walk_this_again` "walk this again", `honor_picker_title` "Walk again" | lower-case on Android |
| mode-honor-pilgrimage | `Scenes/Honor/PilgrimageCatalogView.swift`, `PilgrimageRouteView.swift` | strings with `pilgrimage_*`, `honor_*` | none found |
| mode-seek | `Scenes/ActiveWalk/SeekGatewayView.swift`, `SeekDurationView.swift` | `path_button_seek` "Seek", `path_mode_seek_subtitle` "follow the unknown" | none found |
| intention | `Scenes/ActiveWalk/IntentionSettingView.swift` | `walk_options_intention_dialog_title` "Set Your Intention", `walk_options_intention_title` "Set Intention" | Android option row reads "Set Intention" |
| intention-voice | `IntentionSettingView.swift` "Voice" | `walk_options_intention_voice` "Voice" | none found |
| voice-record | `Scenes/ActiveWalk/`, `Models/Data/DataModels/VoiceRecording.swift` | `summary_recordings_header` "Voice Recordings", `home_recording_count` "voice notes" | no "Record" label found in strings.xml for the walk control |
| transcription-on-device | `Models/TranscriptionService.swift` (WhisperKit) | `transcription_action_transcribe` "Transcribe", `transcription_not_transcribed` | engine name on Android not found |
| auto-transcribe | `Settings/SettingsCards/VoiceCard.swift` "Auto-transcribe" | `settings_auto_transcribe_label` "Auto-transcribe" | none found |
| dynamic-voice | `VoiceCard.swift` "Dynamic Voice" (`Settings.DynamicVoice`) | not found in strings.xml | iOS only on this evidence |
| recordings-search | `Scenes/Settings/RecordingsListView.swift` | `recordings_search_prompt` "Search transcriptions" | none found |
| thought-threads | `Models/` threads | `settings_threads_label` "Thought Threads" | Android: "English recordings for now" (`settings_threads_description`) |
| meditate | `Scenes/ActiveWalk/MeditationView.swift` | `walk_action_meditate` "Begin meditation" | label differs |
| breath-rhythm | `MeditationView.swift` rhythms | `settings_breath_rhythm_label` "Breath rhythm"; `data/sounds/BreathRhythm.kt` | none found |
| meditate-open | "None" rhythm | `BreathRhythm.kt`: "None", "Still focus point, open meditation" | none found |
| voice-guide | `Scenes/Settings/VoiceGuideSettingsView.swift`, "Meditate in silence" | `settings_voice_guide_label` "Voice Guide", `meditation_options_voice_guide_off_subtitle` "Meditate in silence" | none found |
| bells | VoiceGuide / sounds settings | `settings_bell_start_label` "Start bell", `settings_bell_end_label` "End bell" | none found |
| soundscape | `Scenes/ActiveWalk/SoundscapePickerSheet.swift` | `soundscape_picker_title` "Soundscapes" | none found |
| whisper-place | `Scenes/ActiveWalk/WhisperPlacementSheet.swift` | `walk_options_whisper_title` "Leave a Whisper", `walk_options_whisper_locked` "Unlocks at 7 minutes" | none found |
| whisper-hear | `Models/Whisper/WhisperPlayer.swift` | `settings_autoplay_whisper_label` "Auto-play nearby whispers" | none found |
| cairn-start | `Views/Scenery/CairnStonesShape.swift` | `stone_sheet_message` "Start a new cairn here" | none found |
| cairn-add | cairn placement | `placement_stone_placed` "A stone for your cairn." | none found |
| waypoint | `Scenes/ActiveWalk/WaypointMarkingSheet.swift` | `walk_notification_action_mark_waypoint` "Waypoint", `walk_stat_waypoints` | none found |
| seek-clearings | `Views/PilgrimMapView+SeekFog.swift` | `seek_arrival_label_first` "First clearing", `seek_sonar_title` "Sonar" | none found |
| honor-reply | `Scenes/Honor/` | `honor_card_recording_reply`, `honor_card_reply_here` "reply here" | lower-case on Android |
| honor-ghost | `Models/Honor/WayVoicePlayer.swift` | not found in strings.xml ("ghost", "beside") | none found |
| stage-card | `Scenes/Honor/StageMorningCard.swift` | `pilgrimage_morning_walk`, `pilgrimage_morning_close`, `pilgrimage_morning_walk_a11y` | no "card" label; the morning card exists |
| offline-maps | `Scenes/Settings/OfflineMapsView.swift` | `honor_overview_offline_note`; Settings, Data, Maps | none found |
| seal-reveal | `Scenes/SealReveal/SealRevealView.swift` | `seal_reveal_cd` "Walk seal" | none found |
| goshuin-book | `Scenes/Goshuin/GoshuinView.swift` | `goshuin_title` "Goshuin", `home_action_view_goshuin` "View goshuin" | none found |
| milestone | `Scenes/Goshuin/GoshuinMilestones.swift`, `Home/MilestoneMarkerView.swift` | `summary_milestone_first_walk` "Your first walk" and siblings | none found |
| mark-walk | `Scenes/WalkSummary/FaviconSelectorView.swift` "Mark this walk" | `summary_favicon_caption` "Mark this walk" | none found |
| insights | `Scenes/WalkSummary/ActivityInsightsView.swift` | `summary_insights_header` "Insights" | none found |
| elevation | `Scenes/WalkSummary/ElevationProfileView.swift` | `summary_stat_elevation` "Elevation" | none found |
| etegami | etegami share | `etegami_share_button`, `etegami_share_chooser_title` "Share etegami" | none found |
| share-journey | `Scenes/WalkShare/WalkShareView.swift` | share modal strings `share_modal_*` | none found |
| share-interactive | `Scenes/WalkShare/InteractiveShareSection.swift` | `share_interactive_section_label` "Walk with me", `share_interactive_toggle_title` "Interactive" | none found |
| reliquary | `Scenes/WalkSummary/Reliquary/PhotoReliquarySection.swift` | `settings_walk_reliquary_label` "Gather walk photos" | Android photo wording is "your photo gallery" |
| light-reading | `Views/WalkLightReadingCard.swift` | no string in strings.xml; `core/celestial/LightReading` in Kotlin | label not found in strings.xml |
| ai-prompt-style | `Scenes/Prompts/PromptListView.swift` | `prompts_button_title` "Generate AI Prompts"; `prompt_style_reflective_title` "Reflective" | none found |
| ai-prompt-custom | `Scenes/Prompts/CustomPromptEditorView.swift` | `custom_prompt_create_title` "Create Your Own" | none found |
| collective-trail | `Scenes/WalkSummary/CollectiveTrailSection.swift` | `settings_collective_label` "Walk with the collective" | none found |
| streak | `Views/StreakFlameView.swift` | `ui/settings/StreakFlame.kt`; `practice_summary_streak_days` "%1$d days, the path unbroken" | no "Streak flame" label |
| journal-scroll | `Scenes/Home/InkScrollView.swift` | `tab_journal` "Journal" | iOS "ink scroll" not found in strings.xml |
| export | `Models/Data/ExportManager.swift` | `data_action_export` "Export My Data" | none found |
| view-journey | `Scenes/Settings/JourneyViewerView.swift` | not found in strings.xml | label not found |
| widget | `PilgrimWidget/PilgrimHomeWidget.swift` | Glance: `widget_description` "A quiet mantra for your walk.", `widget_mantras` | Glance widget; latest walk or a mantra |
| live-activity | `PilgrimWidget/PilgrimWidgetLiveActivity.swift` | ongoing notification, `walk_notification_*` | Live Activity becomes a notification |
| constellation | `Views/ConstellationOverlay.swift` | `settings_appearance_constellation` "Constellation" | none found |
| celestial | `Models/Astrology/CelestialCalculator.swift` | `summary_celestial_moon_in` "Moon in %1$s" | none found |
| seasonal-colour | `Models/SeasonalColorEngine.swift` | not found in strings.xml | label not found |
| weather | `Models/Weather/WeatherService.swift` | `walk_greeting_weather_clear` and siblings; `about_data_sources_weather_link` "Open-Meteo" | weather source is Open-Meteo |
| turning-kanji | `Models/Astrology/TurningDayService.swift` | `ui/home/banner/TurningDayBanner.kt` draws `marker.kanji()`; no kanji string in strings.xml | kanji comes from code |
| walk-again | `Scenes/Honor/HonorWaysSheet.swift` | `honor_picker_title` "Walk again" | none found |
| privacy | `PrivacyInfo.xcprivacy` | `welcome_privacy_promise` "No accounts. Your recordings stay private and on your device." | none found |
