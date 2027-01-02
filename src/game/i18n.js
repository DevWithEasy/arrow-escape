/**
 * Localisation.
 *
 * Every user-visible string lives in LOCALES. Components never hard-code
 * English, so adding a language is a data change rather than a code change.
 *
 * Two locale tags are supported:
 *   en  English (default)
 *   bn  Bengali (Bangla)
 *
 * `t(locale, key, vars)` interpolates `{name}` placeholders. A missing key
 * falls back to English, then to the key itself, so a partial translation can
 * never blank out the UI.
 */
export const LOCALES = Object.freeze(['en', 'bn']);
export const DEFAULT_LOCALE = 'en';

/** Intl tags used for number and date formatting. */
export const INTL_TAGS = Object.freeze({ en: 'en-US', bn: 'bn-BD' });

const MESSAGES = {
  en: {
    'app.title': 'Arrow Escape',
    'app.tagline': 'Untangle the maze',
    'app.rules': 'Tap an arrow with a clear path to slide it out · Blocked taps cost a heart · Pinch or scroll to zoom, drag to pan',

    'menu.play': 'Play — Level {level}',
    'menu.endless': 'Endless',
    'menu.freeGift': 'Free Gift',
    'menu.giftCooldown': 'Gift in {time}',
    'menu.replayTutorial': 'Replay tutorial',
    'menu.levels': 'Levels',
    'menu.totalStars': 'Total stars',
    'menu.tiers': 'Level tiers',
    'menu.tierLabel': 'Levels {from} to {to}',
    'menu.levelLabel': 'Level {level}',
    'menu.levelLocked': 'Level {level}, locked',
    'menu.settings': 'Settings',
    'menu.soundOn': 'Sound On',
    'menu.soundOff': 'Sound Off',
    'menu.resetProgress': 'Reset progress',
    'menu.daily': 'Daily Challenge',
    'menu.dailyDone': 'Done today',
    'menu.playNow': 'Play Now',
    'menu.dailySub': "Play today's board & earn stars",
    'menu.endlessSub': 'Play without limits',
    'menu.giftSub': 'Claim your reward',
    'menu.achievements': 'Achievements',
    'menu.language': 'Language',
    'menu.powerVault': 'Boosters',
    'menu.campaignProgress': '{cleared}/{total} cleared',
    'menu.chapterRange': 'Levels {from}–{to}',
    'menu.rescueNode': 'Rescue',
    'menu.worldMap': 'Campaign Map',

    'chapter.tutorial': 'First Escape',
    'chapter.meadow': 'Meadow',
    'chapter.river': 'River',
    'chapter.canyon': 'Canyon',
    'chapter.summit': 'Summit',
    'chapter.legend': 'Legend',
    'chapter.tutorialBadge': 'Starter',
    'chapter.badge': 'Ch. {number}',

    'hud.level': 'Level {level}',
    'hud.endless': 'Endless {round}',
    'hud.tutorial': 'Tutorial {step}/{total}',
    'hud.hearts': '{hearts} hearts',
    'hud.arrows': '{cleared}/{total} arrows',
    'hud.moves': '{moves} moves',
    'hud.undo': 'Undo last move',
    'hud.undoShort': 'Undo',
    'hud.pause': 'Pause',
    'hud.sound': 'Sound',
    'hud.restart': 'Restart',
    'hud.fit': 'Fit to screen',
    'hud.combo': '×{multiplier}! · {combo} combo',
    'hud.eraserActive': '🧽 Eraser active — tap ANY arrow to remove it',

    'power.hint': 'Hint',
    'power.eraser': 'Eraser',
    'power.wand': 'Wand',
    'power.guide': 'Guide',
    'power.count': '{label}, {count} remaining',

    'modal.paused': 'Paused',
    'modal.takeBreath': 'Take a breath. Your level is right here.',
    'modal.resume': 'Resume',
    'modal.restartLevel': 'Restart Level',
    'modal.menu': 'Menu',
    'modal.outOfHearts': 'Out of Hearts',
    'modal.tooManyWrong': 'Too many wrong clicks! The arrows are still tangled.',
    'modal.revive': 'Revive (+2 Hearts)',
    'modal.reviveUsed': 'Revive (+2 Hearts) (used)',
    'modal.retryLevel': 'Retry Level',
    'modal.levelComplete': 'Level Complete!',
    'modal.animalRescued': 'Animal Rescued! 🎉',
    'modal.victoryBanner': 'VICTORY',
    'modal.rescuedBanner': 'RESCUED!',
    'modal.defeatBanner': 'OUT OF HEARTS',
    'modal.score': 'Score',
    'modal.movesLabel': 'Moves',
    'modal.heartsLeft': 'Hearts left',
    'modal.best': 'Best',
    'modal.newBest': 'New best!',
    'modal.practiceNotRecorded': 'Practice score not recorded',
    'modal.milestoneReward': 'Milestone reward: +1 Hint 🎁',
    'modal.practiceResult': 'Practice result · max 1 star · next level unlocked · no best score or milestone reward',
    'modal.animalFree': 'The {animal} is free and happy!',
    'modal.nextLevel': 'Next Level ({level})',
    'modal.nextLesson': 'Next Lesson',
    'modal.nextEndless': 'Next Endless ({round})',
    'modal.finish': 'Finish',
    'modal.share': 'Share result',
    'modal.shareCopied': 'Result copied to clipboard',
    'modal.shareFailed': 'Could not share — try again',
    'modal.replayGoal': 'Replay goal: fewer power-ups for a higher score',
    'modal.powerupsUsed': '{count} power-ups used',
    'modal.noPowerups': 'No power-ups used — clean run!',

    'settings.title': 'Settings',
    'settings.sound': 'Sound',
    'settings.musicVolume': 'Music volume',
    'settings.sfxVolume': 'Sound effects volume',
    'settings.haptics': 'Haptics',
    'settings.hapticsDesc': 'Optional device vibration',
    'settings.monochrome': 'Classic monochrome',
    'settings.monochromeDesc': 'Black arrows on white (harder & minimal)',
    'settings.highContrast': 'High contrast',
    'settings.highContrastDesc': 'Colorblind-friendly arrow palette',
    'settings.relaxed': 'Relaxed / Practice',
    'settings.relaxedDesc': 'No heart loss · max 1 campaign star · no best score',
    'settings.resetProgress': 'Reset progress',
    'settings.close': 'Close settings',
    'settings.shortcuts': 'Keyboard: H hint · E eraser · W wand · G guide · U undo · R restart · + / − zoom · 0 fit · Esc menu',
    'settings.privacy': 'Privacy',
    'settings.privacyNote': 'Everything optional is off by default. Turning a switch off stops new collection immediately.',
    'settings.analytics': 'Gameplay analytics',
    'settings.analyticsDesc': 'Coarse, anonymous stats: level, stars, move bucket. No personal or device data.',
    'settings.crash': 'Crash reports',
    'settings.crashDesc': 'Anonymised error reports. Save contents are never included.',
    'settings.cloud': 'Cloud backup',
    'settings.cloudDesc': 'Optional save backup. Requires an account and a connection.',
    'settings.exportSave': 'Export save',
    'settings.deleteCloud': 'Delete cloud backup',
    'settings.cloudUnavailable': 'Cloud backup is not configured in this build.',
    'settings.privacyPolicy': 'Privacy policy',
    'settings.terms': 'Terms of use',
    'settings.legalNote': 'Both pages ship with the app, so they open offline.',
    'account.title': 'Google Account',
    'account.signInGoogle': 'Sign in with Google',
    'account.signOut': 'Sign out',
    'account.syncNow': 'Sync now',
    'account.signingIn': 'Signing in…',
    'account.notConfigured': 'Add Firebase keys in .env.local to enable Google Sign-In and cloud sync.',
    'toast.signedIn': 'Signed in as {name}',
    'toast.signedOut': 'Signed out',
    'toast.signInFailed': 'Google Sign-In failed',
    'toast.synced': 'Progress synced with cloud',
    'toast.syncFailed': 'Cloud sync failed',
    'install.title': 'Install Arrow Escape',
    'install.desc': 'Add to home screen for offline play',
    'install.iosDesc': 'Tap Share, then Add to Home Screen',
    'install.button': 'Install',
    'install.dismiss': 'Dismiss install prompt',
    'settings.on': 'On',
    'settings.off': 'Off',

    'daily.title': 'Daily Challenge',
    'daily.description': 'One board per day, the same for everyone.',
    'daily.play': 'Play today\'s board',
    'daily.completed': 'Completed today',
    'daily.notPlayed': 'Not played yet',
    'daily.streak': '{count}-day streak',
    'daily.bestScore': 'Daily best',
    'daily.nextIn': 'Next board in {time}',
    'daily.cleared': 'Daily cleared! Score {score}.',
    'daily.failed': 'Daily failed — try again tomorrow.',
    'daily.resultSaved': 'Your daily result is saved for {date}.',

    'achievements.title': 'Achievements',
    'achievements.summary': '{unlocked} of {total} unlocked',
    'achievements.unlockedToast': 'Achievement unlocked: {name}',
    'achievements.progress': '{current}/{target}',
    'achievements.done': 'Done',

    'share.title': 'Arrow Escape',
    'share.text': 'Arrow Escape — {chapter}, Level {level}: {stars}★ · Score {score} · {moves} moves · {hearts} hearts left',
    'share.textDaily': 'Arrow Escape Daily {date}: {stars}★ · Score {score} · {moves} moves',
    'share.noSolution': 'This card contains no board layout and no solution.',

    'coach.gotIt': 'Got it',
    'coach.default': 'Tap a free arrow to slide it out',

    'announce.wrongTap': 'Wrong tap. {hearts} hearts left.',
    'announce.wrongTapOne': 'Wrong tap. 1 heart left.',
    'announce.relaxedBlocked': 'Blocked. No heart lost in practice mode.',
    'announce.levelComplete': '{rescued}Level complete. {stars} stars. Score {score}.',
    'announce.rescued': 'Animal rescued. ',
    'announce.combo': 'Combo times {multiplier}.',
    'announce.hint': 'Hint shown on an arrow. {left} hints left.',
    'announce.eraserReady': 'Eraser ready. Tap any arrow to remove it.',
    'announce.eraserCancelled': 'Eraser cancelled.',
    'announce.wand': 'Wand used. Removing {count} arrows.',
    'announce.revive': 'Revived with 2 hearts.',
    'announce.dailySaved': 'Daily result saved.',

    'toast.outOfHints': 'Out of Hints! Get free ones in the menu 🎁',
    'toast.outOfErasers': 'Out of Erasers! Get free ones in the menu 🎁',
    'toast.outOfWands': 'Out of Wands! Get free ones in the menu 🎁',
    'toast.noFreeArrow': 'No free arrow — try Eraser!',
    'toast.noWandTarget': 'No free arrows for the Wand',
    'toast.eraserReady': 'Eraser ready — tap any arrow!',
    'toast.eraserCancelled': 'Eraser cancelled',
    'toast.erased': 'Erased!',
    'toast.wrongClick': 'Wrong Click! −1 ❤️',
    'toast.blockedByCage': 'Blocked by cage! −1 ❤️',
    'toast.relaxed': 'Relaxed mode — no heart lost',
    'toast.revived': 'Revived with 2 hearts! ❤️',
    'toast.lastMoveUndone': 'Last move undone · one undo per level',
    'toast.giftClaimed': 'Free gift claimed: +2 Hint, +1 Eraser, +1 Wand 🎁',
    'toast.progressReset': 'Progress reset',
    'toast.languageChanged': 'Language changed to English',
    'toast.exported': 'Save exported',
    'toast.exportFailed': 'Export is not available here',
    'toast.imported': 'Save imported',
    'toast.importFailed': 'That file is not a valid save',
    'toast.cloudDeleted': 'Cloud backup deleted',
    'toast.cloudUnavailable': 'Cloud backup is not configured',
    'toast.consentUpdated': 'Privacy setting updated',

    'error.title': 'Something went wrong',
    'error.body': 'Arrow Escape hit an unexpected error. Your saved progress is still safe.',
    'error.reload': 'Reload Arrow Escape',
    'error.details': 'Technical details',
    'error.detailsHint': 'Include this when reporting the problem on GitHub. It contains no saved progress.',

    'loader.preparing': 'Preparing {label}…',
    'loader.building': 'Building a solvable board',
    'loader.back': 'Back to menu',

    'common.stars': '{stars} of {max} stars',
    'common.date': '{date}',
    'common.level': 'Level {level}',
    'common.share': 'Share',
    'common.close': 'Close',
    'hud.zoomIn': 'Zoom in',
    'hud.zoomOut': 'Zoom out',
    'hud.zoomedIn': 'Zoomed in — tap to fit board',
    'hud.zoomLabel': 'Zoom {percent}% · Fit',
    'common.shareFailed': 'Sharing is not available here',
    'common.copied': 'Copied to clipboard',

    'common.now': 'now',
    'settings.resetConfirm': 'Reset all progress?',
    'daily.firstAttemptOnly': 'Only today\'s first attempt counts. A retry is just for practice.',
    'toast.giftWait': 'Next gift in {time}',
    'toast.levelRestarted': 'Level restarted',
    'toast.generationFailed': 'Could not generate a valid level. Please retry.',
    'announce.animalRescued': 'Animal rescued.',
    'announce.levelComplete': 'Level complete. {stars} stars. Score {score}.',
    'announce.levelCompleteOne': 'Level complete. {stars} star. Score {score}.',
    'announce.combo': 'Combo times {multiplier}.',
    'announce.blockedRelaxed': 'Blocked. No heart lost in practice mode.',
    'announce.wrongTap': 'Wrong tap. {hearts} hearts left.',
    'announce.wrongTapOne': 'Wrong tap. {hearts} heart left.',
    'announce.hint': 'Hint shown on an arrow. {hints} hints left.',
    'announce.eraserCancelled': 'Eraser cancelled.',
    'announce.eraserReady': 'Eraser ready. Tap any arrow to remove it.',
    'announce.wand': 'Wand used. Removing {arrows} arrows.',
    'announce.wandOne': 'Wand used. Removing {arrows} arrow.',
    'announce.revived': 'Revived with 2 hearts.',
    'arrow.up': 'Arrow pointing up',
    'arrow.down': 'Arrow pointing down',
    'arrow.left': 'Arrow pointing left',
    'arrow.right': 'Arrow pointing right',
    'animal.sheep': 'sheep',
    'animal.penguin': 'penguin',
    'label.starter': 'Starter',
    'label.tricky': 'Tricky',
    'label.expert': 'Expert',
    'label.master': 'Master',
    'label.legend': 'Legend',
    'label.endless': 'Endless',
    'label.daily': 'Daily',
    'label.tutorial': 'Tutorial',
    'label.tangle': 'Tangle',
    'label.orbit': 'Orbit',
    'label.wild-leaf': 'Wild Leaf',
    'label.heart-knot': 'Heart Knot',
    'label.gemstone': 'Gemstone',
    'label.camel-maze': 'Camel Maze',
    'label.animal-rescue': 'Animal Rescue',
    'label.first-arrow': 'First Arrow',
    'label.find-the-order': 'Find the Order',
    'label.bent-paths': 'Bent Paths',
    'label.hearts': 'Hearts',
    'label.hint': 'Hint',
    'label.eraser': 'Eraser',
    'label.wand': 'Wand',
    'label.rescue-cage': 'Rescue Cage',
    'label.combo': 'Combo',
    'label.final-mix': 'Final Mix',
    'label.grand-maze': 'Grand Maze',
    'tutorial.1.objective': 'Exit one free arrow',
    'tutorial.1.coach': 'This arrow has a clear path to the edge. Tap it to escape.',
    'tutorial.2.objective': 'Remove the free arrow first',
    'tutorial.2.coach': 'The right arrow is free. Remove it first to open the left arrow’s path.',
    'tutorial.3.objective': 'Read a bent arrow and clear in order',
    'tutorial.3.coach': 'Arrows can bend. Follow each path to its head, then remove the free arrows.',
    'tutorial.4.objective': 'Avoid blocked taps',
    'tutorial.4.coach': 'A blocked tap costs one heart. Find a clear exit before tapping.',
    'tutorial.5.objective': 'Use Hint to find the exit',
    'tutorial.5.coach': 'Only one arrow is free. Press Hint to reveal it.',
    'tutorial.6.objective': 'Erase any arrow to break the knot',
    'tutorial.6.coach': 'Eraser can remove any arrow. Turn it on, then tap the arrow you want gone.',
    'tutorial.7.objective': 'Clear several free arrows with Wand',
    'tutorial.7.coach': 'Wand removes up to three free arrows. Use it to clear this open board.',
    'tutorial.8.objective': 'Respect the cage and erase a blocked arrow',
    'tutorial.8.coach': 'The cage blocks rays. The arrow at the left edge needs Eraser; the others are free.',
    'tutorial.9.objective': 'Build a combo with quick clears',
    'tutorial.9.coach': 'Clear free arrows quickly to raise your combo multiplier and score.',
    'tutorial.10.objective': 'Combine paths, order and free exits',
    'tutorial.10.coach': 'Use everything you learned: follow the bends, find free exits and clear in order.',
  },

  bn: {
    'app.title': 'অ্যারো এসকেপ',
    'app.tagline': 'জাল সাজিয়ে পথ বের করুন',
    'app.rules': 'খালি পথওয়ালা তীরে ট্যাপ করুন · ভুল ট্যাপে একটি হার্ট কমে · জুম করতে পিঞ্চ বা স্ক্রল, সরাতে টেনে নিন',

    'menu.play': 'খেলুন — লেভেল {level}',
    'menu.endless': 'অনন্ত',
    'menu.freeGift': 'ফ্রি গিফট',
    'menu.giftCooldown': '{time} পরে গিফট',
    'menu.replayTutorial': 'টিউটোরিয়াল আবার',
    'menu.levels': 'লেভেল',
    'menu.totalStars': 'মোট স্টার',
    'menu.tiers': 'লেভেল ভাগ',
    'menu.tierLabel': 'লেভেল {from} থেকে {to}',
    'menu.levelLabel': 'লেভেল {level}',
    'menu.levelLocked': 'লেভেল {level}, বন্ধ',
    'menu.settings': 'সেটিংস',
    'menu.soundOn': 'সাউন্ড চালু',
    'menu.soundOff': 'সাউন্ড বন্ধ',
    'menu.resetProgress': 'অগ্রগতি রিসেট',
    'menu.daily': 'ডেইলি চ্যালেঞ্জ',
    'menu.dailyDone': 'আজ শেষ হয়েছে',
    'menu.playNow': 'এখনই খেলুন',
    'menu.dailySub': 'আজকের বোর্ড খেলুন ও স্টার জিতুন',
    'menu.endlessSub': 'সীমা ছাড়াই খেলুন',
    'menu.giftSub': 'পুরস্কার সংগ্রহ করুন',
    'menu.achievements': 'অর্জন',
    'menu.language': 'ভাষা',
    'menu.powerVault': 'বুস্টার',
    'menu.campaignProgress': '{cleared}/{total} সম্পন্ন',
    'menu.chapterRange': 'লেভেল {from}–{to}',
    'menu.rescueNode': 'উদ্ধার',
    'menu.worldMap': 'ক্যাম্পেইন ম্যাপ',

    'chapter.tutorial': 'প্রথম পথ',
    'chapter.meadow': 'ঘাসের মাঠ',
    'chapter.river': 'নদী',
    'chapter.canyon': 'উপত্যকা',
    'chapter.summit': 'শিখর',
    'chapter.legend': 'কিম্বদন্তি',
    'chapter.tutorialBadge': 'স্টার্টার',
    'chapter.badge': 'অ. {number}',

    'hud.level': 'লেভেল {level}',
    'hud.endless': 'অনন্ত {round}',
    'hud.tutorial': 'টিউটোরিয়াল {step}/{total}',
    'hud.hearts': '{hearts} হার্ট',
    'hud.arrows': '{cleared}/{total} তীর',
    'hud.moves': '{moves} চাল',
    'hud.undo': 'শেষ চাল পূর্বাবস্থায় আনুন',
    'hud.undoShort': 'পূর্বাবস্থা',
    'hud.pause': 'বিরতি',
    'hud.sound': 'সাউন্ড',
    'hud.restart': 'আবার শুরু',
    'hud.fit': 'স্ক্রিনে বসান',
    'hud.combo': '×{multiplier}! · {combo} কম্বো',
    'hud.eraserActive': '🧽 ইরেজার চালু — যেকোনো তীরে ট্যাপ করুন',

    'power.hint': 'ইঙ্গিত',
    'power.eraser': 'ইরেজার',
    'power.wand': 'জাদুর ছড়ি',
    'power.guide': 'গাইড',
    'power.count': '{label}, {count}টি বাকি',

    'modal.paused': 'বিরতি',
    'modal.takeBreath': 'একটু বিশ্রাম নিন। আপনার লেভেল এখানেই আছে।',
    'modal.resume': 'আবার শুরু',
    'modal.restartLevel': 'লেভেল আবার',
    'modal.menu': 'মেনু',
    'modal.outOfHearts': 'হার্ট শেষ',
    'modal.tooManyWrong': 'অনেক বেশি ভুল ট্যাপ! তীরগুলো এখনো জড়ানো।',
    'modal.revive': 'পুনরুজ্জীবিত (+২ হার্ট)',
    'modal.reviveUsed': 'পুনরুজ্জীবিত (+২ হার্ট) (ব্যবহৃত)',
    'modal.retryLevel': 'আবার চেষ্টা',
    'modal.levelComplete': 'লেভেল সম্পূর্ণ!',
    'modal.animalRescued': 'প্রাণী মুক্ত! 🎉',
    'modal.victoryBanner': 'বিজয়!',
    'modal.rescuedBanner': 'উদ্ধার!',
    'modal.defeatBanner': 'হার্ট শেষ',
    'modal.score': 'স্কোর',
    'modal.movesLabel': 'চাল',
    'modal.heartsLeft': 'হার্ট বাকি',
    'modal.best': 'সেরা',
    'modal.newBest': 'নতুন সেরা!',
    'modal.practiceNotRecorded': 'অনুশীলন স্কোর সংরক্ষিত হয় না',
    'modal.milestoneReward': 'মাইলফলক পুরস্কার: +১ ইঙ্গিত 🎁',
    'modal.practiceResult': 'অনুশীলন ফল · সর্বোচ্চ ১ স্টার · পরের লেভেল খুলবে · সেরা স্কোর বা পুরস্কার নেই',
    'modal.animalFree': '{animal} মুক্ত ও খুশি!',
    'modal.nextLevel': 'পরের লেভেল ({level})',
    'modal.nextLesson': 'পরের পাঠ',
    'modal.nextEndless': 'পরের অনন্ত ({round})',
    'modal.finish': 'শেষ',
    'modal.share': 'ফল শেয়ার করুন',
    'modal.shareCopied': 'ফল ক্লিপবোর্ডে কপি হয়েছে',
    'modal.shareFailed': 'শেয়ার করা যায়নি — আবার চেষ্টা করুন',
    'modal.replayGoal': 'আবার খেলার লক্ষ্য: কম পাওয়ার-আপ দিয়ে বেশি স্কোর',
    'modal.powerupsUsed': '{count}টি পাওয়ার-আপ ব্যবহৃত',
    'modal.noPowerups': 'কোনো পাওয়ার-আপ নেই — নিখুঁত রান!',

    'settings.title': 'সেটিংস',
    'settings.sound': 'সাউন্ড',
    'settings.musicVolume': 'সংগীত ভলিউম',
    'settings.sfxVolume': 'সাউন্ড ইফেক্ট ভলিউম',
    'settings.haptics': 'হ্যাপটিক্স',
    'settings.hapticsDesc': 'ঐচ্ছিক ডিভাইস কম্পন',
    'settings.monochrome': 'ক্লাসিক মনোক্রোম',
    'settings.monochromeDesc': 'সাদায় কালো তীর (কঠিন ও ন্যূনতম)',
    'settings.highContrast': 'হাই কনট্রাস্ট',
    'settings.highContrastDesc': 'রঙ অন্ধতা-বান্ধব তীর প্যালেট',
    'settings.relaxed': 'শিথিল / অনুশীলন',
    'settings.relaxedDesc': 'হার্ট কমে না · সর্বোচ্চ ১ স্টার · সেরা স্কোর নেই',
    'settings.resetProgress': 'অগ্রগতি রিসেট',
    'settings.close': 'সেটিংস বন্ধ',
    'settings.shortcuts': 'কীবোর্ড: H ইঙ্গিত · E ইরেজার · W ছড়ি · G গাইড · U পূর্বাবস্থা · R আবার · + / − জুম · 0 ফিট · Esc মেনু',
    'settings.privacy': 'গোপনীয়তা',
    'settings.privacyNote': 'ঐচ্ছিক সবকিছু ডিফল্টভাবে বন্ধ থাকে। সুইচ বন্ধ করলে নতুন তথ্য সংগ্রহ সঙ্গে সঙ্গে থেমে যায়।',
    'settings.analytics': 'গেমপ্লে পরিসংখ্যান',
    'settings.analyticsDesc': 'মোটামুটি, বেনাম পরিসংখ্যান: লেভেল, স্টার, চাল-সীমা। কোনো ব্যক্তিগত বা ডিভাইসের তথ্য নয়।',
    'settings.crash': 'ক্র্যাশ রিপোর্ট',
    'settings.crashDesc': 'বেনাম ত্রুটি রিপোর্ট। সেভের কনটেন্ট কখনো অন্তর্ভুক্ত হয় না।',
    'settings.cloud': 'ক্লাউড ব্যাকআপ',
    'settings.cloudDesc': 'ঐচ্ছিক সেভ ব্যাকআপ। অ্যাকাউন্ট ও ইন্টারনেট সংযোগ প্রয়োজন।',
    'settings.exportSave': 'সেভ এক্সপোর্ট করুন',
    'settings.deleteCloud': 'ক্লাউড ব্যাকআপ মুছুন',
    'settings.cloudUnavailable': 'এই বিল্ডে ক্লাউড ব্যাকআপ সেট আপ করা নেই।',
    'settings.privacyPolicy': 'গোপনীয়তা নীতি',
    'settings.terms': 'ব্যবহারের শর্ত',
    'settings.legalNote': 'দুটো পাতাই অ্যাপের সঙ্গে আসে, তাই অফলাইনেও খোলে।',
    'account.title': 'গুগল অ্যাকাউন্ট',
    'account.signInGoogle': 'গুগল দিয়ে সাইন ইন',
    'account.signOut': 'সাইন আউট',
    'account.syncNow': 'এখনই সিঙ্ক করুন',
    'account.signingIn': 'সাইন ইন হচ্ছে…',
    'account.notConfigured': 'গুগল সাইন ইন ও ক্লাউড সিঙ্ক চালু করতে ফায়ারবেস কনফিগারেশন যোগ করুন।',
    'toast.signedIn': '{name} হিসেবে সাইন ইন হয়েছে',
    'toast.signedOut': 'সাইন আউট হয়েছে',
    'toast.signInFailed': 'গুগল সাইন ইন ব্যর্থ হয়েছে',
    'toast.synced': 'প্রোগ্রেস ক্লাউডে সিঙ্ক হয়েছে',
    'toast.syncFailed': 'ক্লাউড সিঙ্ক ব্যর্থ হয়েছে',
    'install.title': 'অ্যারো এস্কেপ ইন্সটল করুন',
    'install.desc': 'অফলাইনে খেলতে হোম স্ক্রিনে যোগ করুন',
    'install.iosDesc': 'শেয়ার ট্যাপ করে হোম স্ক্রিনে যোগ করুন',
    'install.button': 'ইন্সটল',
    'install.dismiss': 'ইন্সটল বার্তা বন্ধ করুন',
    'settings.on': 'চালু',
    'settings.off': 'বন্ধ',

    'daily.title': 'ডেইলি চ্যালেঞ্জ',
    'daily.description': 'দিনে একটি বোর্ড, সবার জন্য একই।',
    'daily.play': 'আজকের বোর্ড খেলুন',
    'daily.completed': 'আজ সম্পন্ন হয়েছে',
    'daily.notPlayed': 'এখনো খেলা হয়নি',
    'daily.streak': '{count} দিনের ধারাবাহিকতা',
    'daily.bestScore': 'ডেইলি সেরা',
    'daily.nextIn': 'পরের বোর্ড {time} পরে',
    'daily.cleared': 'ডেইলি সম্পন্ন! স্কোর {score}।',
    'daily.failed': 'ডেইলি ব্যর্থ — আগামীকাল আবার চেষ্টা করুন।',
    'daily.resultSaved': 'আপনার ডেইলি ফল {date} তারিখের জন্য সংরক্ষিত।',

    'achievements.title': 'অর্জন',
    'achievements.summary': '{total}টির মধ্যে {unlocked}টি অর্জিত',
    'achievements.unlockedToast': 'অর্জন অর্জিত: {name}',
    'achievements.progress': '{current}/{target}',
    'achievements.done': 'সম্পন্ন',

    'share.title': 'অ্যারো এসকেপ',
    'share.text': 'অ্যারো এসকেপ — {chapter}, লেভেল {level}: {stars}★ · স্কোর {score} · {moves} চাল · {hearts} হার্ট বাকি',
    'share.textDaily': 'অ্যারো এসকেপ ডেইলি {date}: {stars}★ · স্কোর {score} · {moves} চাল',
    'share.noSolution': 'এই কার্ডে কোনো বোর্ড বিন্যাস বা সমাধান নেই।',

    'coach.gotIt': 'বুঝেছি',
    'coach.default': 'খালি পথওয়ালা তীরে ট্যাপ করুন',

    'announce.wrongTap': 'ভুল ট্যাপ। {hearts} হার্ট বাকি।',
    'announce.wrongTapOne': 'ভুল ট্যাপ। ১ হার্ট বাকি।',
    'announce.relaxedBlocked': 'আটকে আছে। অনুশীলন মোডে হার্ট কমে না।',
    'announce.levelComplete': '{rescued}লেভেল সম্পূর্ণ। {stars} স্টার। স্কোর {score}।',
    'announce.rescued': 'প্রাণী মুক্ত। ',
    'announce.combo': 'কম্বো {multiplier} গুণ।',
    'announce.hint': 'ইঙ্গিত দেখানো হয়েছে। {left}টি ইঙ্গিত বাকি।',
    'announce.eraserReady': 'ইরেজার প্রস্তুত। যেকোনো তীরে ট্যাপ করুন।',
    'announce.eraserCancelled': 'ইরেজার বাতিল।',
    'announce.wand': 'ছড়ি ব্যবহৃত। {count}টি তীর সরানো হচ্ছে।',
    'announce.revive': '২ হার্টে পুনরুজ্জীবিত।',
    'announce.dailySaved': 'ডেইলি ফল সংরক্ষিত।',

    'toast.outOfHints': 'ইঙ্গিত শেষ! মেনুতে ফ্রি নিন 🎁',
    'toast.outOfErasers': 'ইরেজার শেষ! মেনুতে ফ্রি নিন 🎁',
    'toast.outOfWands': 'ছড়ি শেষ! মেনুতে ফ্রি নিন 🎁',
    'toast.noFreeArrow': 'খালি তীর নেই — ইরেজার চেষ্টা করুন!',
    'toast.noWandTarget': 'ছড়ির জন্য খালি তীর নেই',
    'toast.eraserReady': 'ইরেজার প্রস্তুত — যেকোনো তীরে ট্যাপ করুন!',
    'toast.eraserCancelled': 'ইরেজার বাতিল',
    'toast.erased': 'মুছে ফেলা হয়েছে!',
    'toast.wrongClick': 'ভুল ট্যাপ! −১ ❤️',
    'toast.blockedByCage': 'খাঁচায় আটকে! −১ ❤️',
    'toast.relaxed': 'অনুশীলন মোড — হার্ট কমেনি',
    'toast.revived': '২ হার্টে পুনরুজ্জীবিত! ❤️',
    'toast.lastMoveUndone': 'শেষ চাল পূর্বাবস্থায় এসেছে · প্রতি লেভেলে একবার',
    'toast.giftClaimed': 'ফ্রি গিফট পাওয়া গেছে: +২ ইঙ্গিত, +১ ইরেজার, +১ ছড়ি 🎁',
    'toast.progressReset': 'অগ্রগতি রিসেট হয়েছে',
    'toast.languageChanged': 'ভাষা বাংলায় পরিবর্তিত হয়েছে',
    'toast.exported': 'সেভ এক্সপোর্ট হয়েছে',
    'toast.exportFailed': 'এখানে এক্সপোর্ট করা যায়নি',
    'toast.imported': 'সেভ আমদানি হয়েছে',
    'toast.importFailed': 'ফাইলটি বৈধ সেভ নয়',
    'toast.cloudDeleted': 'ক্লাউড ব্যাকআপ মুছে ফেলা হয়েছে',
    'toast.cloudUnavailable': 'ক্লাউড ব্যাকআপ সেট আপ করা নেই',
    'toast.consentUpdated': 'গোপনীয়তা সেটিং আপডেট হয়েছে',

    'error.title': 'কিছু ভুল হয়েছে',
    'error.body': 'অ্যারো এসকেপ একটি প্রত্যাশিত ত্রুটি সম্পর্কে পেয়েছে। আপনার সংরক্ষিত অগ্রগতি নিরাপদ।',
    'error.reload': 'অ্যারো এসকেপ আবার চালু করুন',
    'error.details': 'প্রযুক্তিগত বিবরণ',
    'error.detailsHint': 'GitHub-এ সমস্যাটা জানানোর সময় এটি যুক্ত করুন। এতে কোনো সংরক্ষিত অগ্রগতি নেই।',

    'loader.preparing': '{label} প্রস্তুত হচ্ছে…',
    'loader.building': 'সমাধানযোগ্য বোর্ড তৈরি হচ্ছে',
    'loader.back': 'মেনুতে ফিরুন',

    'common.stars': '{max} স্টারের মধ্যে {stars}',
    'common.date': '{date}',
    'common.level': 'লেভেল {level}',
    'common.share': 'শেয়ার করুন',
    'common.close': 'বন্ধ করুন',
    'hud.zoomIn': 'জুম ইন',
    'hud.zoomOut': 'জুম আউট',
    'hud.zoomedIn': 'জুম করা — বোর্ড ফিট করতে ট্যাপ করুন',
    'hud.zoomLabel': 'জুম {percent}% · ফিট',
    'common.shareFailed': 'এখানে শেয়ার করা যায়নি',
    'common.copied': 'ক্লিপবোর্ডে কপি হয়েছে',

    'common.now': 'এখনই',
    'settings.resetConfirm': 'সব অগ্রগতি রিসেট করবেন?',
    'daily.firstAttemptOnly': 'শুধু আজকের প্রথম চেষ্টা গণনা হয়। আবার খেললে তা কেবল অনুশীলন।',
    'toast.giftWait': 'পরের গিফট {time} পরে',
    'toast.levelRestarted': 'লেভেল আবার শুরু হয়েছে',
    'toast.generationFailed': 'সঠিক লেভেল তৈরি করা যায়নি। আবার চেষ্টা করুন।',
    'announce.animalRescued': 'প্রাণী উদ্ধার হয়েছে।',
    'announce.levelComplete': 'লেভেল সম্পূর্ণ। {stars}টি স্টার। স্কোর {score}।',
    'announce.levelCompleteOne': 'লেভেল সম্পূর্ণ। {stars}টি স্টার। স্কোর {score}।',
    'announce.combo': 'কম্বো {multiplier} গুণ।',
    'announce.blockedRelaxed': 'পথ বন্ধ। অনুশীলন মোডে হার্ট কমেনি।',
    'announce.wrongTap': 'ভুল ট্যাপ। {hearts}টি হার্ট বাকি।',
    'announce.wrongTapOne': 'ভুল ট্যাপ। {hearts}টি হার্ট বাকি।',
    'announce.hint': 'একটি তীরে ইঙ্গিত দেখানো হয়েছে। {hints}টি ইঙ্গিত বাকি।',
    'announce.eraserCancelled': 'ইরেজার বাতিল হয়েছে।',
    'announce.eraserReady': 'ইরেজার প্রস্তুত। যেকোনো তীরে ট্যাপ করে মুছুন।',
    'announce.wand': 'ছড়ি ব্যবহার হয়েছে। {arrows}টি তীর সরানো হচ্ছে।',
    'announce.wandOne': 'ছড়ি ব্যবহার হয়েছে। {arrows}টি তীর সরানো হচ্ছে।',
    'announce.revived': '২ হার্টে পুনরুজ্জীবিত।',
    'arrow.up': 'উপরমুখী তীর',
    'arrow.down': 'নিচমুখী তীর',
    'arrow.left': 'বামমুখী তীর',
    'arrow.right': 'ডানমুখী তীর',
    'animal.sheep': 'ভেড়া',
    'animal.penguin': 'পেঙ্গুইন',
    'label.starter': 'শুরু',
    'label.tricky': 'কৌশলী',
    'label.expert': 'দক্ষ',
    'label.master': 'ওস্তাদ',
    'label.legend': 'কিংবদন্তি',
    'label.endless': 'অনন্ত',
    'label.daily': 'ডেইলি',
    'label.tutorial': 'টিউটোরিয়াল',
    'label.tangle': 'জট',
    'label.orbit': 'বৃত্ত',
    'label.wild-leaf': 'বুনো পাতা',
    'label.heart-knot': 'হৃদয়ের গিঁট',
    'label.gemstone': 'রত্ন',
    'label.camel-maze': 'উটের গোলকধাঁধা',
    'label.animal-rescue': 'প্রাণী উদ্ধার',
    'label.first-arrow': 'প্রথম তীর',
    'label.find-the-order': 'ক্রম খুঁজুন',
    'label.bent-paths': 'বাঁকা পথ',
    'label.hearts': 'হার্ট',
    'label.hint': 'ইঙ্গিত',
    'label.eraser': 'ইরেজার',
    'label.wand': 'জাদুর ছড়ি',
    'label.rescue-cage': 'উদ্ধারের খাঁচা',
    'label.combo': 'কম্বো',
    'label.final-mix': 'শেষ মিশ্রণ',
    'label.grand-maze': 'মহা গোলকধাঁধা',
    'tutorial.1.objective': 'একটি মুক্ত তীর বের করুন',
    'tutorial.1.coach': 'এই তীরের সামনে কিনারা পর্যন্ত পথ খালি। বের করতে ট্যাপ করুন।',
    'tutorial.2.objective': 'আগে মুক্ত তীরটি সরান',
    'tutorial.2.coach': 'ডান দিকের তীরটি মুক্ত। আগে সেটি সরালে বাম তীরের পথ খুলবে।',
    'tutorial.3.objective': 'বাঁকা তীর চিনে ক্রম মেনে সরান',
    'tutorial.3.coach': 'তীর বাঁকা হতে পারে। প্রতিটি পথ ধরে মাথা পর্যন্ত যান, তারপর মুক্ত তীরগুলো সরান।',
    'tutorial.4.objective': 'আটকে থাকা তীরে ট্যাপ করবেন না',
    'tutorial.4.coach': 'আটকে থাকা তীরে ট্যাপ করলে একটি হার্ট কমে। ট্যাপের আগে খালি পথ খুঁজুন।',
    'tutorial.5.objective': 'ইঙ্গিত দিয়ে পথ খুঁজুন',
    'tutorial.5.coach': 'মাত্র একটি তীর মুক্ত। সেটি দেখতে ইঙ্গিত চাপুন।',
    'tutorial.6.objective': 'যেকোনো তীর মুছে জট খুলুন',
    'tutorial.6.coach': 'ইরেজার যেকোনো তীর মুছতে পারে। এটি চালু করে যে তীর সরাতে চান তাতে ট্যাপ করুন।',
    'tutorial.7.objective': 'ছড়ি দিয়ে কয়েকটি মুক্ত তীর সরান',
    'tutorial.7.coach': 'ছড়ি একসাথে তিনটি পর্যন্ত মুক্ত তীর সরায়। এই খোলা বোর্ডে এটি ব্যবহার করুন।',
    'tutorial.8.objective': 'খাঁচা এড়িয়ে আটকে থাকা তীর মুছুন',
    'tutorial.8.coach': 'খাঁচা তীরের পথ আটকায়। বাম কিনারার তীরটির জন্য ইরেজার লাগবে; বাকিগুলো মুক্ত।',
    'tutorial.9.objective': 'দ্রুত সরিয়ে কম্বো গড়ুন',
    'tutorial.9.coach': 'মুক্ত তীর দ্রুত সরিয়ে কম্বো গুণক ও স্কোর বাড়ান।',
    'tutorial.10.objective': 'পথ, ক্রম ও মুক্ত তীর একসাথে মেলান',
    'tutorial.10.coach': 'যা শিখেছেন সব কাজে লাগান: বাঁক ধরে এগোন, খালি পথ খুঁজুন, ক্রম মেনে সরান।',
  },
};

/** Achievements are data-driven; their names/descriptions are localised keys. */
export const ACHIEVEMENT_MESSAGES = {
  en: {
    'achievement.firstClear.name': 'First Escape',
    'achievement.firstClear.desc': 'Clear your first level',
    'achievement.tenClears.name': 'Getting the Hang',
    'achievement.tenClears.desc': 'Clear 10 levels',
    'achievement.tutorialDone.name': 'Schooled',
    'achievement.tutorialDone.desc': 'Finish the tutorial',
    'achievement.perfect.name': 'Flawless',
    'achievement.perfect.desc': 'Clear a level with all 3 hearts',
    'achievement.combo5.name': 'On a Roll',
    'achievement.combo5.desc': 'Reach a ×5 combo',
    'achievement.noPower.name': 'Purist',
    'achievement.noPower.desc': 'Clear 5 levels without a power-up',
    'achievement.dailyStreak.name': 'Daily Habit',
    'achievement.dailyStreak.desc': 'Complete 3 daily challenges in a row',
    'achievement.endless10.name': 'Deep End',
    'achievement.endless10.desc': 'Reach Endless round 10',
    'achievement.legend.name': 'Legend',
    'achievement.legend.desc': 'Clear Level 100',
  },
  bn: {
    'achievement.firstClear.name': 'প্রথম পথ',
    'achievement.firstClear.desc': 'প্রথম লেভেল সম্পন্ন করুন',
    'achievement.tenClears.name': 'অভ্যাস গড়ে ওঠা',
    'achievement.tenClears.desc': '১০টি লেভেল সম্পন্ন করুন',
    'achievement.tutorialDone.name': 'পাঠ শেষ',
    'achievement.tutorialDone.desc': 'টিউটোরিয়াল শেষ করুন',
    'achievement.perfect.name': 'নিখুঁত',
    'achievement.perfect.desc': '৩ হার্ট নিয়ে লেভেল সম্পন্ন করুন',
    'achievement.combo5.name': 'ধারাবাহিক',
    'achievement.combo5.desc': '×৫ কম্বো অর্জন করুন',
    'achievement.noPower.name': 'বিশুদ্ধ খেলোয়াড়',
    'achievement.noPower.desc': 'পাওয়ার-আপ ছাড়া ৫টি লেভেল সম্পন্ন করুন',
    'achievement.dailyStreak.name': 'ডেইলি অভ্যাস',
    'achievement.dailyStreak.desc': 'টানা ৩ দিনের ডেইলি সম্পন্ন করুন',
    'achievement.endless10.name': 'গভীরে',
    'achievement.endless10.desc': 'অনন্ত রাউন্ড ১০-এ পৌঁছান',
    'achievement.legend.name': 'কিম্বদন্তি',
    'achievement.legend.desc': 'লেভেল ১০০ সম্পন্ন করুন',
  },
};

export function normaliseLocale(value) {
  return LOCALES.includes(value) ? value : DEFAULT_LOCALE;
}

function rawLookup(locale, key) {
  const table = MESSAGES[locale];
  if (table && Object.prototype.hasOwnProperty.call(table, key)) return table[key];
  const fallback = MESSAGES[DEFAULT_LOCALE];
  if (fallback && Object.prototype.hasOwnProperty.call(fallback, key)) return fallback[key];
  const achievementTable = ACHIEVEMENT_MESSAGES[locale];
  if (achievementTable && Object.prototype.hasOwnProperty.call(achievementTable, key)) return achievementTable[key];
  const achievementFallback = ACHIEVEMENT_MESSAGES[DEFAULT_LOCALE];
  if (achievementFallback && Object.prototype.hasOwnProperty.call(achievementFallback, key)) return achievementFallback[key];
  return key;
}

/** Translate a key, interpolating `{placeholder}` tokens. */
export function t(locale, key, vars) {
  const localeTag = normaliseLocale(locale);
  let text = rawLookup(localeTag, key);
  if (vars) {
    text = text.replace(/\{(\w+)\}/g, (match, name) => {
      if (!Object.prototype.hasOwnProperty.call(vars, name)) return match;
      const value = vars[name];
      // Numbers are formatted for the locale, so Bengali copy gets Bengali
      // digits (৪২) instead of Latin ones (42).
      if (typeof value === 'number' && Number.isFinite(value)) return formatNumber(localeTag, value);
      return String(value);
    });
  }
  return text;
}

/** Locale-aware number formatting (Bengali digits under bn). */
export function formatNumber(locale, value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '0';
  try {
    return new Intl.NumberFormat(INTL_TAGS[normaliseLocale(locale)]).format(n);
  } catch {
    return String(n);
  }
}

/** Locale-aware date formatting for an ISO `YYYY-MM-DD` string. */
export function formatDate(locale, isoDate) {
  if (typeof isoDate !== 'string' || !isoDate) return '';
  try {
    const parsed = new Date(`${isoDate}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return isoDate;
    return new Intl.DateTimeFormat(INTL_TAGS[normaliseLocale(locale)], {
      day: 'numeric', month: 'short', year: 'numeric',
    }).format(parsed);
  } catch {
    return isoDate;
  }
}

/** Compact "6h 12m" style duration, localised. */
export function formatDuration(locale, ms) {
  const total = Math.max(0, Math.floor(Number(ms) || 0));
  const minutes = Math.floor(total / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  const bn = normaliseLocale(locale) === 'bn';
  const n = value => formatNumber(locale, value);
  if (days > 0) return `${n(days)}${bn ? ' দিন' : 'd'} ${n(hours % 24)}${bn ? ' ঘ' : 'h'}`;
  if (hours > 0) return `${n(hours)}${bn ? ' ঘ' : 'h'} ${n(minutes % 60)}${bn ? ' মি' : 'm'}`;
  return `${n(minutes)}${bn ? ' মি' : 'm'}`;
}

/**
 * Localise a level label such as "Expert · Orbit", "Endless 4" or
 * "Daily · 2026-12-28". Level configs keep one English label because the
 * generator, saves and tests treat it as an identifier.
 */
export function formatLevelLabel(locale, label) {
  if (normaliseLocale(locale) === DEFAULT_LOCALE) return label;
  return String(label ?? '').split(' · ').map(part => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(part)) return formatDate(locale, part);
    const [, name, number] = part.match(/^(.*?)(?: (\d+))?$/);
    const text = t(locale, `label.${name.toLowerCase().replace(/ /g, '-')}`);
    return number ? `${text} ${formatNumber(locale, number)}` : text;
  }).join(' · ');
}

/** Every key a locale must define, so translations cannot silently rot. */
export function missingKeys(locale) {
  const target = MESSAGES[locale];
  if (!target) return ['<unknown locale>'];
  const reference = MESSAGES[DEFAULT_LOCALE];
  const missing = Object.keys(reference).filter(key => !Object.prototype.hasOwnProperty.call(target, key));
  const achievementReference = ACHIEVEMENT_MESSAGES[DEFAULT_LOCALE];
  const achievementTarget = ACHIEVEMENT_MESSAGES[locale];
  for (const key of Object.keys(achievementReference)) {
    if (!achievementTarget || !Object.prototype.hasOwnProperty.call(achievementTarget, key)) missing.push(key);
  }
  return missing;
}

export const __internals = { MESSAGES };
