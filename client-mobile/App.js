import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking as RNLinking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as ExpoLinking from 'expo-linking';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StripeProvider, useStripe } from '@stripe/stripe-react-native';
import { AuthProvider, useAuth } from './src/context/AuthContext';

const Stack = createNativeStackNavigator();
const APP_LOGO = require('./assets/adaptai-logo.png');

const GENDER_OPTIONS = ['Erkek', 'Kadin'];
const EXPERIENCE_OPTIONS = ['Baslangic', 'Orta', 'Ileri', 'Profesyonel'];
const TRAINING_DAYS_OPTIONS = ['2', '3', '4', '5', '6'];
const TRAINING_LOCATION_OPTIONS = ['Ev', 'Spor Salonu', 'Acik Alan'];
const PROGRAM_GOALS = ['Kas Kazanimi', 'Guc Artisi', 'Yag Kaybi', 'Genel Fitness', 'Dayaniklilik', 'Esneklik'];
const APP_MENU = [
  { key: 'Dashboard', label: 'Dashboard' },
  { key: 'Programs', label: 'Programlar' },
  { key: 'WorkoutLog', label: 'Antrenman Kayitlari' },
  { key: 'BodyAnalysis', label: 'Vucut Analizi' },
  { key: 'Nutrition', label: 'Beslenme', premiumOnly: true },
  { key: 'ExerciseLibrary', label: 'Kutuphane', premiumOnly: true },
  { key: 'ExpertConsult', label: 'Uzmana Sor', premiumOnly: true },
  { key: 'Profile', label: 'Profil' },
];

const EXPERT_MENU = [
  { key: 'Dashboard', label: 'Dashboard' },
  { key: 'ExpertConsult', label: 'Mesajlarim' },
];

const QUICK_EXPERT_PROMPTS = [
  'Program listesini yinele ve bu haftayi net yaz.',
  'Son programa gore agirlik artisi onerisi ver.',
  'Beslenme listemi hedefime gore gunceller misin?',
  'Form hatalarimi duzeltmek icin 3 net tavsiye ver.',
];

const EXERCISES_LIBRARY = [
  {
    id: 'barbell-squat',
    name: 'Barbell Squat',
    category: 'Bacak',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/ultWZbUMPL8',
    notes: 'Core sabit, dizleri ayak ucuyla hizali tut.',
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift',
    category: 'Arka Bacak',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/2SHsk9AzdjA',
    notes: 'Kalca geriye, sirt notr, bar vucuda yakin.',
  },
  {
    id: 'bench-press',
    name: 'Bench Press',
    category: 'Gogus',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/rT7DgCr-3pg',
    notes: 'Omuzlari geriye kilitle, kontrollu inis yap.',
  },
  {
    id: 'incline-dumbbell-press',
    name: 'Incline Dumbbell Press',
    category: 'Gogus',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/8iPEnn-ltC8',
    notes: 'Dirsek acisini koru, ust goguse odaklan.',
  },
  {
    id: 'pull-up',
    name: 'Pull-Up',
    category: 'Sirt',
    level: 'Ileri',
    videoUrl: 'https://www.youtube.com/embed/eGo4IYlbE5g',
    notes: 'Kurek kemiklerini asagi al, sallanmadan cek.',
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    category: 'Sirt',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/CAwf7n6Luuc',
    notes: 'Bari gogse cekerken gogsu dik tut.',
  },
  {
    id: 'overhead-press',
    name: 'Overhead Press',
    category: 'Omuz',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/2yjwXTZQDDI',
    notes: 'Kalca sik, beli koru, bar dik hizada ilerlesin.',
  },
  {
    id: 'lateral-raise',
    name: 'Dumbbell Lateral Raise',
    category: 'Omuz',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/3VcKaXpzqRo',
    notes: 'Hafif kirik dirsek, momentum kullanma.',
  },
  {
    id: 'barbell-row',
    name: 'Barbell Row',
    category: 'Sirt',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/kBWAon7ItDw',
    notes: 'Gogsu acik tut, beli yuvarlama.',
  },
  {
    id: 'plank',
    name: 'Plank',
    category: 'Core',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/pSHjTRCQxIw',
    notes: 'Vucut duz cizgi, kalca ne dusuk ne yuksek.',
  },
  {
    id: 'hanging-leg-raise',
    name: 'Hanging Leg Raise',
    category: 'Core',
    level: 'Ileri',
    videoUrl: 'https://www.youtube.com/embed/l4kQd9eWclE',
    notes: 'Hareketi salinimla degil karindan baslat.',
  },
  {
    id: 'hip-thrust',
    name: 'Hip Thrust',
    category: 'Kalca',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/LM8XHLYJoYs',
    notes: 'Ust noktada kalcayi tam sik, belden itme.',
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    category: 'Bacak',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/2C-uNgKwPLE',
    notes: 'On diz-ayak hatti korunur, dengeyi core ile sagla.',
  },
  {
    id: 'deadlift',
    name: 'Conventional Deadlift',
    category: 'Arka Bacak',
    level: 'Ileri',
    videoUrl: 'https://www.youtube.com/embed/op9kVnSso6Q',
    notes: 'Bari bacaklara yakin tut, bel notr kalmali.',
  },
  {
    id: 'seated-cable-row',
    name: 'Seated Cable Row',
    category: 'Sirt',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/HJSVR_67OlM',
    notes: 'Cekerken gogus acik, omuzlar kulaga cikmasin.',
  },
  {
    id: 'face-pull',
    name: 'Face Pull',
    category: 'Omuz',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/rep-qVOkqgk',
    notes: 'Arka omuz aktivasyonu icin ipi yuz hizasina cek.',
  },
  {
    id: 'triceps-pushdown',
    name: 'Triceps Pushdown',
    category: 'Kol',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/2-LAMcpzODU',
    notes: 'Dirsekler sabit, hareket sadece onkoldan gelsin.',
  },
  {
    id: 'barbell-curl',
    name: 'Barbell Curl',
    category: 'Kol',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/kwG2ipFRgfo',
    notes: 'Dirsekleri govdeye yakin tut, salinim yapma.',
  },
  {
    id: 'calf-raise',
    name: 'Standing Calf Raise',
    category: 'Bacak',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/-M4-G8p8fmc',
    notes: 'Alt noktada esnet, ustte 1 saniye sik.',
  },
  {
    id: 'russian-twist',
    name: 'Russian Twist',
    category: 'Core',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/wkD8rjkodUI',
    notes: 'Gogus acik, bele yuk bindirmeden kontrollu don.',
  },
];

const getImagePickerMediaTypes = (kind = 'images') => {
  const mediaType = ImagePicker.MediaType || {};
  const imageType = mediaType.images || mediaType.Images || 'images';
  const videoType = mediaType.videos || mediaType.Videos || 'videos';
  return kind === 'all' ? [imageType, videoType] : [imageType];
};

const normalizeDateForApi = (value) => {
  const raw = (value || '').trim();
  if (!raw) return new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const dotOrSlash = raw.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (dotOrSlash) {
    const [, d, m, y] = dotOrSlash;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  const dash = raw.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (dash) {
    const [, d, m, y] = dash;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }
  return raw;
};

const getYouTubeId = (url = '') => {
  const match = url.match(/(?:embed\/|v=|youtu\.be\/)([a-zA-Z0-9_-]{6,})/);
  return match?.[1] || '';
};

const getYouTubeThumbnail = (url = '') => {
  const id = getYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : '';
};

const toWatchUrl = (url = '') => {
  const id = getYouTubeId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : url;
};

const Card = ({ children, style }) => {
  const { user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  return <View style={[styles.card, isPremium ? styles.cardPremium : null, style]}>{children}</View>;
};
const ScreenShell = ({ children }) => (
  <SafeAreaView style={styles.screen}>
    <View style={styles.bgGrid} />
    {children}
  </SafeAreaView>
);

const PrimaryButton = ({ title, onPress, loading, type = 'primary' }) => {
  const { user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const resolvedType = type === 'primary' && isPremium ? 'premium' : type;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        resolvedType === 'secondary' ? styles.buttonSecondary : resolvedType === 'premium' ? styles.buttonPremium : styles.buttonPrimary,
        pressed ? styles.buttonPressed : null,
        loading ? styles.buttonDisabled : null,
      ]}
      onPress={onPress}
      disabled={loading}
    >
      <Text style={resolvedType === 'secondary' ? styles.buttonTextDark : styles.buttonTextLight}>
        {loading ? 'Yukleniyor...' : title}
      </Text>
    </Pressable>
  );
};

const ChoiceGroup = ({ label, options, value, onChange }) => (
  <View style={styles.choiceGroup}>
    <Text style={styles.choiceLabel}>{label}</Text>
    <View style={styles.choiceWrap}>
      {options.map((option) => {
        const optionValue = typeof option === 'string' ? option : option.value;
        const optionLabel = typeof option === 'string' ? option : option.label;
        const isSelected = value === optionValue;
        return (
          <Pressable
            key={optionValue}
            onPress={() => onChange(optionValue)}
            style={[styles.choiceChip, isSelected ? styles.choiceChipSelected : null]}
          >
            <Text style={[styles.choiceChipText, isSelected ? styles.choiceChipTextSelected : null]}>{optionLabel}</Text>
          </Pressable>
        );
      })}
    </View>
  </View>
);

const ExerciseVideoCard = ({ exercise }) => {
  const [thumbLoading, setThumbLoading] = useState(true);
  const thumb = getYouTubeThumbnail(exercise.videoUrl);

  const openVideo = async () => {
    const watchUrl = toWatchUrl(exercise.videoUrl);
    const canOpen = await RNLinking.canOpenURL(watchUrl);
    if (!canOpen) return Alert.alert('Hata', 'Video acilamadi.');
    await RNLinking.openURL(watchUrl);
  };

  return (
    <Card style={styles.exerciseCard}>
      <View style={styles.videoThumbWrap}>
        {thumb ? (
          <>
            {thumbLoading ? (
              <View style={styles.videoLoader}>
                <ActivityIndicator size="small" color="#d773ff" />
                <Text style={styles.videoLoaderText}>Video yukleniyor...</Text>
              </View>
            ) : null}
            <Image
              source={{ uri: thumb }}
              style={styles.videoThumb}
              resizeMode="cover"
              onLoadStart={() => setThumbLoading(true)}
              onLoadEnd={() => setThumbLoading(false)}
              onError={() => setThumbLoading(false)}
            />
          </>
        ) : (
          <View style={styles.videoLoader}>
            <Text style={styles.videoLoaderText}>Video onizleme bulunamadi.</Text>
          </View>
        )}
      </View>

      <Text style={[styles.sectionTitle, styles.sectionTitlePremium]}>{exercise.name}</Text>
      <Text style={styles.metaText}>
        {exercise.category} | Seviye: {exercise.level}
      </Text>
      <Text style={styles.dayExercise}>{exercise.notes}</Text>
      <PrimaryButton title="Videoyu Ac" onPress={openVideo} />
    </Card>
  );
};

const MobileExpertReplyScreen = ({ route, navigation }) => {
  const { api, isAuthenticated } = useAuth();
  const [feedback, setFeedback] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const consultationId = Number(route.params?.consultationId || 0);
  const hasValidLinkParams = consultationId > 0;

  const submitReply = async () => {
    const body = feedback.trim();
    if (!consultationId) return Alert.alert('Hata', 'Gecersiz yanit linki.');
    if (body.length < 3) return Alert.alert('Uyari', 'Yanit en az 3 karakter olmali.');
    if (sending) return;
    setSending(true);
    try {
      await api.post('/api/expert-consult/expert/reply', { consultationId, feedback: body });
      setDone(true);
      Alert.alert('Basarili', 'Yanit kaydedildi.');
    } catch (e) {
      Alert.alert('Hata', e.response?.data?.error || e.message || 'Yanit kaydedilemedi.');
    } finally {
      setSending(false);
    }
  };

  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.premiumPageTitle}>Hizli Uzman Yaniti</Text>
        <Text style={styles.premiumLead}>
          {hasValidLinkParams
            ? `Kayit #${consultationId} icin cevabini direkt app'ten gonder.`
            : 'Bu ekran uzman hesabindan gelen kayit id ile acilir.'}
        </Text>
        <Card style={styles.premiumFormCard}>
          {!hasValidLinkParams ? (
            <>
              <Text style={styles.metaText}>Gecersiz ya da eksik link parametresi.</Text>
              <PrimaryButton
                title="Ana Sayfaya Don"
                type="secondary"
                onPress={() => navigation.navigate(isAuthenticated ? 'Dashboard' : 'Home')}
              />
            </>
          ) : null}
          {hasValidLinkParams ? (
            <>
          {done ? <Text style={styles.newReplyBanner}>Yanit kaydedildi. Kullanici uygulamada gorebilir.</Text> : null}
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Uzman cevabini yaz..."
            placeholderTextColor="#b992e8"
            multiline
            value={feedback}
            onChangeText={setFeedback}
          />
          <PrimaryButton title={sending ? 'Gonderiliyor...' : 'Yaniti Kaydet'} loading={sending} onPress={submitReply} />
          <PrimaryButton
            title="Ana Sayfaya Don"
            type="secondary"
            onPress={() => navigation.navigate(isAuthenticated ? 'Dashboard' : 'Home')}
          />
            </>
          ) : null}
        </Card>
      </ScrollView>
    </ScreenShell>
  );
};

const DropdownField = ({ label, placeholder, options, value, onChange }) => {
  const [open, setOpen] = useState(false);
  const selectedLabel =
    options.find((option) => (typeof option === 'string' ? option : option.value) === value)?.label ||
    options.find((option) => (typeof option === 'string' ? option : option.value) === value) ||
    '';

  return (
    <View style={styles.dropdownField}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <Pressable style={styles.dropdownTrigger} onPress={() => setOpen((prev) => !prev)}>
        <Text style={styles.dropdownTriggerText}>{selectedLabel || placeholder}</Text>
        <Text style={styles.dropdownArrow}>{open ? '▲' : '▼'}</Text>
      </Pressable>
      {open && (
        <View style={styles.dropdownMenu}>
          <ScrollView nestedScrollEnabled style={styles.dropdownScroll}>
            {options.map((option) => {
              const optionValue = typeof option === 'string' ? option : option.value;
              const optionLabel = typeof option === 'string' ? option : option.label;
              const selected = optionValue === value;
              return (
                <Pressable
                  key={optionValue}
                  style={[styles.dropdownItem, selected ? styles.dropdownItemSelected : null]}
                  onPress={() => {
                    onChange(optionValue);
                    setOpen(false);
                  }}
                >
                  <Text style={[styles.dropdownItemText, selected ? styles.dropdownItemTextSelected : null]}>
                    {optionLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
};

const AppMenuBar = ({ navigation, current, isPremium }) => (
  <AppMenuBarInner navigation={navigation} current={current} isPremium={isPremium} />
);

const AppMenuBarInner = ({ navigation, current, isPremium }) => {
  const { user } = useAuth();
  const isExpert = Number(user?.is_expert) === 1;
  const menuItems = isExpert ? EXPERT_MENU : APP_MENU.filter((item) => !item.premiumOnly || isPremium);
  return (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={[styles.menuBar, isPremium ? styles.menuBarPremium : null]}
  >
    {menuItems.map((item) => (
      <Pressable
        key={item.key}
        onPress={() => navigation.navigate(item.key)}
        style={[
          styles.menuChip,
          isPremium ? styles.menuChipPremium : null,
          current === item.key ? (isPremium ? styles.menuChipActivePremium : styles.menuChipActive) : null,
        ]}
      >
        <Text
          style={[
            styles.menuChipText,
            isPremium ? styles.menuChipTextPremium : null,
            current === item.key ? (isPremium ? styles.menuChipTextActivePremium : styles.menuChipTextActive) : null,
          ]}
        >
          {item.label}
        </Text>
      </Pressable>
    ))}
  </ScrollView>
  );
};

const AuthenticatedPage = ({ navigation, current, title, isPremium, children }) => (
  <ScreenShell>
    <AppMenuBar navigation={navigation} current={current} isPremium={isPremium} />
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.pageHeader}>
        <Image source={APP_LOGO} style={styles.headerLogo} resizeMode="cover" />
        <Text style={[styles.pageTitle, isPremium ? styles.pageTitlePremium : null]}>{title}</Text>
        <Text style={[styles.pageSubtitle, isPremium ? styles.pageSubtitlePremium : null]}>
          Web deneyiminin mobil uyumlu versiyonu
        </Text>
      </View>
      {children}
    </ScrollView>
  </ScreenShell>
);

const HomeScreen = ({ navigation }) => (
  <ScreenShell>
    <ScrollView contentContainerStyle={styles.content}>
      <Image source={APP_LOGO} style={styles.homeLogo} resizeMode="cover" />
      <Text style={styles.subtitle}>AI Destekli Kisisel Antrenman</Text>
      <Card style={styles.standardPackageCard}>
        <View style={styles.packageTopRow}>
          <Text style={styles.homePackageTitle}>Standart Paket</Text>
          <View style={styles.activePill}>
            <Text style={styles.activePillText}>Aktif</Text>
          </View>
        </View>
        <Text style={styles.standardPackageHint}>Temel fitness yolculuğun icin en iyi baslangıç.</Text>
        <Text style={styles.listItem}>✓ Kisisel Profil Oluşturma</Text>
        <Text style={styles.listItem}>✓ Fiziksel Veri Girişi</Text>
        <Text style={styles.listItem}>✓ Default Antrenman Programı</Text>
        <Text style={[styles.listItem, styles.listItemLast]}>✓ 1 Tane Vucut Analiz Hakkı</Text>
        <PrimaryButton title="KAYDOL" onPress={() => navigation.navigate('Register')} />
      </Card>
      <Card style={styles.premiumPackageCard}>
        <View style={styles.packageTopRow}>
          <Text style={styles.homePackageTitlePremium}>Premium Paket</Text>
          <View style={styles.premiumActivePill}>
            <Text style={styles.premiumActivePillText}>Aktif</Text>
          </View>
        </View>
        <Text style={styles.premiumPackageHint}>Gelişmis özelliklerle hedefe daha hızlı ulaş.</Text>
        <Text style={styles.listItem}>• Kisisel Detayli Profil Oluşturma</Text>
        <Text style={styles.listItem}>• Sınırsız Vücut Analizi</Text>
        <Text style={styles.listItem}>• AI Antrenman Programı</Text>
        <Text style={styles.listItem}>• Gelişmiş Analiz</Text>
        <Text style={styles.listItem}>• Beslenme Takibi</Text>
        <Text style={styles.listItem}>• Video Rehberler</Text>
        <Text style={[styles.listItem, styles.listItemLast]}>• Öncelikli Destek (uzmana sor)</Text>
        <PrimaryButton title="PREMIUM KAYDOL" type="premium" onPress={() => navigation.navigate('PremiumPayment')} />
      </Card>
      <Pressable onPress={() => navigation.navigate('Login')}>
        <Text style={styles.linkText}>Zaten hesabin var mi? Giris Yap</Text>
      </Pressable>
    </ScrollView>
  </ScreenShell>
);

const RegisterScreen = ({ navigation }) => {
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', gender: '', password: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    setError('');
    if (form.password !== form.confirmPassword) return setError('Sifreler eslesmiyor.');
    setLoading(true);
    const result = await register({ name: form.name, email: form.email, password: form.password, gender: form.gender || null });
    setLoading(false);
    if (!result.success) setError(result.error);
  };

  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={APP_LOGO} style={styles.authLogo} resizeMode="cover" />
        <Text style={styles.pageTitle}>Kayit Ol</Text>
        <Card>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <TextInput style={styles.input} placeholder="Ad Soyad" placeholderTextColor="#8bb3d8" value={form.name} onChangeText={(v) => setForm((p) => ({ ...p, name: v }))} />
          <TextInput style={styles.input} placeholder="E-posta" placeholderTextColor="#8bb3d8" keyboardType="email-address" autoCapitalize="none" value={form.email} onChangeText={(v) => setForm((p) => ({ ...p, email: v }))} />
          <ChoiceGroup label="Cinsiyet" options={GENDER_OPTIONS} value={form.gender} onChange={(gender) => setForm((p) => ({ ...p, gender }))} />
          <TextInput style={styles.input} placeholder="Sifre" placeholderTextColor="#8bb3d8" secureTextEntry value={form.password} onChangeText={(v) => setForm((p) => ({ ...p, password: v }))} />
          <TextInput style={styles.input} placeholder="Sifre Tekrar" placeholderTextColor="#8bb3d8" secureTextEntry value={form.confirmPassword} onChangeText={(v) => setForm((p) => ({ ...p, confirmPassword: v }))} />
          <PrimaryButton title="Kayit Ol" onPress={onSubmit} loading={loading} />
          <Pressable onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>Zaten hesabin var mi? Giris Yap</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </ScreenShell>
  );
};

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async () => {
    setError('');
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (!result.success) setError(result.error);
  };

  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={APP_LOGO} style={styles.authLogo} resizeMode="cover" />
        <Text style={styles.pageTitle}>Giris Yap</Text>
        <Card>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <TextInput style={styles.input} placeholder="E-posta" placeholderTextColor="#8bb3d8" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />
          <TextInput style={styles.input} placeholder="Sifre" placeholderTextColor="#8bb3d8" secureTextEntry value={password} onChangeText={setPassword} />
          <PrimaryButton title="Giris Yap" onPress={onSubmit} loading={loading} />
          <Pressable onPress={() => navigation.navigate('Register')}>
            <Text style={styles.linkText}>Hesabin yok mu? Kayit Ol</Text>
          </Pressable>
        </Card>
      </ScrollView>
    </ScreenShell>
  );
};

const PremiumPaymentScreen = ({ navigation }) => {
  const { api } = useAuth();
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const [loading, setLoading] = useState(false);

  const handlePayment = async () => {
    try {
      setLoading(true);
      const response = await api.post('/api/auth/premium/mobile/payment-sheet-init', {});
      const { paymentIntentClientSecret, customerId, ephemeralKeySecret, paymentIntentId } = response.data;
      const initResult = await initPaymentSheet({
        merchantDisplayName: 'AdaptAI',
        customerId,
        customerEphemeralKeySecret: ephemeralKeySecret,
        paymentIntentClientSecret,
      });
      if (initResult.error) throw new Error(initResult.error.message);
      const paymentResult = await presentPaymentSheet();
      if (paymentResult.error) throw new Error(paymentResult.error.message);
      navigation.navigate('PremiumRegister', { paymentIntentId });
    } catch (error) {
      Alert.alert('Odeme Hatasi', error.message || 'Odeme baslatilamadi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={APP_LOGO} style={styles.authLogo} resizeMode="cover" />
        <Text style={styles.premiumPageTitle}>Premium Odeme</Text>
        <Text style={styles.premiumLead}>Guvenli odeme ile premium ozelliklerin kilidini ac.</Text>
        <Card style={styles.premiumFormCard}>
          <PrimaryButton title="TRY 30.00 Ode ve Devam Et" loading={loading} onPress={handlePayment} />
          <PrimaryButton title="Standart Kayda Don" type="secondary" onPress={() => navigation.navigate('Register')} />
        </Card>
      </ScrollView>
    </ScreenShell>
  );
};

const PremiumRegisterScreen = ({ route }) => {
  const { api, completeAuth } = useAuth();
  const paymentIntentId = route.params?.paymentIntentId;
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    gender: '',
    height_cm: '',
    weight_kg: '',
    age: '',
    experience_level: '',
    weekly_training_days: '',
    training_location: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!paymentIntentId) return setError('Odeme bilgisi bulunamadi.');
    if (form.password !== form.confirmPassword) return setError('Sifreler eslesmiyor.');
    setLoading(true);
    setError('');
    try {
      const response = await api.post('/api/auth/premium/mobile/register-after-payment', {
        paymentIntentId,
        name: form.name,
        email: form.email,
        password: form.password,
        gender: form.gender || null,
        height_cm: form.height_cm ? Number(form.height_cm) : null,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        age: form.age ? Number(form.age) : null,
        experience_level: form.experience_level || null,
        weekly_training_days: form.weekly_training_days ? Number(form.weekly_training_days) : null,
        training_location: form.training_location || null,
      });
      await completeAuth(response.data.token, response.data.user);
    } catch (submitError) {
      setError(submitError.response?.data?.error || 'Premium kayit tamamlanamadi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenShell>
      <ScrollView contentContainerStyle={styles.content}>
        <Image source={APP_LOGO} style={styles.authLogo} resizeMode="cover" />
        <Text style={styles.premiumPageTitle}>Premium Kayit</Text>
        <Text style={styles.premiumLead}>Odeme sonrasi hesap detaylarini tamamla.</Text>
        <Card style={styles.premiumFormCard}>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <TextInput style={styles.premiumInput} placeholder="Ad Soyad" placeholderTextColor="#cda7ff" value={form.name} onChangeText={(v) => setForm((p) => ({ ...p, name: v }))} />
          <TextInput style={styles.premiumInput} placeholder="E-posta" placeholderTextColor="#cda7ff" autoCapitalize="none" keyboardType="email-address" value={form.email} onChangeText={(v) => setForm((p) => ({ ...p, email: v }))} />
          <TextInput style={styles.premiumInput} placeholder="Sifre" placeholderTextColor="#cda7ff" secureTextEntry value={form.password} onChangeText={(v) => setForm((p) => ({ ...p, password: v }))} />
          <TextInput style={styles.premiumInput} placeholder="Sifre Tekrar" placeholderTextColor="#cda7ff" secureTextEntry value={form.confirmPassword} onChangeText={(v) => setForm((p) => ({ ...p, confirmPassword: v }))} />
          <ChoiceGroup label="Cinsiyet" options={GENDER_OPTIONS} value={form.gender} onChange={(gender) => setForm((p) => ({ ...p, gender }))} />
          <TextInput style={styles.premiumInput} placeholder="Boy (cm)" placeholderTextColor="#cda7ff" keyboardType="numeric" value={form.height_cm} onChangeText={(v) => setForm((p) => ({ ...p, height_cm: v }))} />
          <TextInput style={styles.premiumInput} placeholder="Kilo (kg)" placeholderTextColor="#cda7ff" keyboardType="numeric" value={form.weight_kg} onChangeText={(v) => setForm((p) => ({ ...p, weight_kg: v }))} />
          <TextInput style={styles.premiumInput} placeholder="Yas" placeholderTextColor="#cda7ff" keyboardType="numeric" value={form.age} onChangeText={(v) => setForm((p) => ({ ...p, age: v }))} />
          <ChoiceGroup label="Deneyim Seviyesi" options={EXPERIENCE_OPTIONS} value={form.experience_level} onChange={(experience_level) => setForm((p) => ({ ...p, experience_level }))} />
          <ChoiceGroup label="Haftalik Gun" options={TRAINING_DAYS_OPTIONS} value={form.weekly_training_days} onChange={(weekly_training_days) => setForm((p) => ({ ...p, weekly_training_days }))} />
          <ChoiceGroup label="Antrenman Yeri" options={TRAINING_LOCATION_OPTIONS} value={form.training_location} onChange={(training_location) => setForm((p) => ({ ...p, training_location }))} />
          <PrimaryButton title="Premium Hesabi Olustur" loading={loading} onPress={handleSubmit} />
        </Card>
      </ScrollView>
    </ScreenShell>
  );
};

const DashboardScreen = ({ navigation }) => {
  const { api, user, logout } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const isExpert = Number(user?.is_expert) === 1;
  const [profile, setProfile] = useState(user);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const requests = [api.get('/api/users/profile')];
        if (!isExpert) {
          requests.push(api.get('/api/programs/my-programs'));
        }
        const [profileRes, programsRes] = await Promise.all(requests);
        setProfile(profileRes.data);
        setPrograms(programsRes?.data || []);
      } catch {
        Alert.alert('Hata', 'Dashboard verisi alinamadi.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [api, isExpert]);

  if (isExpert) {
    return (
      <AuthenticatedPage navigation={navigation} current="Dashboard" isPremium={isPremium} title={`Hos Geldin Hoca, ${profile?.name || 'Uzman'}`}>
        {loading ? <ActivityIndicator color="#00e8ff" /> : null}
        <Card>
          <Text style={[styles.sectionTitle, isPremium ? styles.sectionTitlePremium : null]}>Mesajlarim</Text>
          <Text style={styles.metaText}>Kullanicilarin Uzmana Sor mesajlari burada listelenir.</Text>
          <PrimaryButton title="Mesaj Kutusunu Ac" onPress={() => navigation.navigate('ExpertConsult')} />
          <PrimaryButton title="Cikis Yap" type="secondary" onPress={logout} />
        </Card>
      </AuthenticatedPage>
    );
  }

  return (
    <AuthenticatedPage navigation={navigation} current="Dashboard" isPremium={isPremium} title={`Hos Geldin, ${profile?.name || 'Kullanici'}`}>
      {loading ? <ActivityIndicator color="#00e8ff" /> : null}
      <Card>
        <Text style={[styles.sectionTitle, isPremium ? styles.sectionTitlePremium : null]}>Hizli Islemler</Text>
        <PrimaryButton title="Programlari Ac" onPress={() => navigation.navigate('Programs')} />
        <PrimaryButton title="Antrenman Kaydet" type="secondary" onPress={() => navigation.navigate('WorkoutLog')} />
        <PrimaryButton title="Cikis Yap" type="secondary" onPress={logout} />
      </Card>
      <Card>
        <Text style={[styles.sectionTitle, isPremium ? styles.sectionTitlePremium : null]}>Son Programlar</Text>
        {programs.slice(0, 3).map((p) => (
          <Pressable key={p.id} style={styles.listRow} onPress={() => navigation.navigate('ProgramDetail', { id: p.id })}>
            <Text style={styles.listRowTitle}>{p.program_name}</Text>
            <Text style={styles.listRowSub}>{p.goal || 'Genel Fitness'}</Text>
          </Pressable>
        ))}
      </Card>
    </AuthenticatedPage>
  );
};

const ProgramsScreen = ({ navigation }) => {
  const { api, user } = useAuth();
  const [programs, setPrograms] = useState([]);
  const [goal, setGoal] = useState('Genel Fitness');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const creatingRef = useRef(false);
  const isPremium = Number(user?.is_premium) === 1;

  const loadPrograms = async ({ silent = false } = {}) => {
    setLoading(true);
    try {
      const res = await api.get('/api/programs/my-programs');
      setPrograms(res.data || []);
      return true;
    } catch {
      if (!silent) Alert.alert('Hata', 'Programlar alinamadi.');
      return false;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrograms();
  }, []);

  const createProgram = async () => {
    if (creatingRef.current) return;
    creatingRef.current = true;
    setCreating(true);
    const existingIds = new Set(programs.map((program) => program.id));
    try {
      const res = await api.post('/api/programs/create', isPremium ? { goal } : {}, { timeout: 60000 });
      if (res.data?.program) {
        setPrograms((prev) => [res.data.program, ...prev]);
      }
      const refreshed = await loadPrograms({ silent: true });
      Alert.alert('Basarili', refreshed ? 'Program olusturuldu.' : 'Program olusturuldu. Listeyi yenilemek icin sayfayi tekrar acabilirsin.');
    } catch (e) {
      const maybeCreated = e.code === 'ECONNABORTED' || !e.response;
      if (maybeCreated) {
        try {
          const check = await api.get('/api/programs/my-programs');
          const nextPrograms = check.data || [];
          setPrograms(nextPrograms);
          const hasNewProgram = nextPrograms.some((program) => !existingIds.has(program.id));
          Alert.alert(
            hasNewProgram ? 'Basarili' : 'Bilgi',
            hasNewProgram ? 'Program olusturuldu.' : 'Istek devam ediyor olabilir. Biraz sonra listeyi yenile.'
          );
          return;
        } catch {
          Alert.alert('Bilgi', 'Program olusturma istegi gonderildi. Biraz sonra sayfayi yenile.');
          return;
        }
      }
      Alert.alert('Hata', e.response?.data?.error || 'Program olusturulamadi.');
    } finally {
      setCreating(false);
      creatingRef.current = false;
    }
  };

  const deleteProgram = async (id) => {
    try {
      await api.delete(`/api/programs/${id}`);
      await loadPrograms();
    } catch {
      Alert.alert('Hata', 'Program silinemedi.');
    }
  };

  return (
    <AuthenticatedPage navigation={navigation} current="Programs" isPremium={isPremium} title="Programlar">
      <Card>
        {isPremium ? <ChoiceGroup label="Program Kategorisi" options={PROGRAM_GOALS} value={goal} onChange={setGoal} /> : null}
        <PrimaryButton title={creating ? 'Olusturuluyor...' : '+ Yeni Program Olustur'} onPress={createProgram} loading={creating} />
      </Card>
      {loading ? <ActivityIndicator color="#00e8ff" /> : null}
      {programs.map((program) => (
        <Card key={program.id}>
          <Text style={[styles.sectionTitle, isPremium ? styles.sectionTitlePremium : null]}>{program.program_name}</Text>
          <Text style={styles.metaText}>Hedef: {program.goal || 'Genel Fitness'}</Text>
          <PrimaryButton title="Detaylari Gor" onPress={() => navigation.navigate('ProgramDetail', { id: program.id })} />
          <PrimaryButton title="Sil" type="secondary" onPress={() => deleteProgram(program.id)} />
        </Card>
      ))}
    </AuthenticatedPage>
  );
};

const ProgramDetailScreen = ({ route, navigation }) => {
  const { api, user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const [program, setProgram] = useState(null);
  const [loading, setLoading] = useState(true);
  const id = route.params?.id;

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/api/programs/${id}`);
        setProgram(res.data);
      } catch {
        Alert.alert('Hata', 'Program detayi alinamadi.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [api, id]);

  return (
    <AuthenticatedPage navigation={navigation} current="Programs" isPremium={isPremium} title="Program Detayi">
      {loading ? <ActivityIndicator color="#00e8ff" /> : null}
      {program ? (
        <Card>
          <Text style={[styles.sectionTitle, isPremium ? styles.sectionTitlePremium : null]}>{program.program_name}</Text>
          {(program.day_list || []).map((dayBlock) => (
            <View key={`day-${dayBlock.day}`} style={styles.dayBlock}>
              <Text style={styles.dayTitle}>{dayBlock.day}. Gun</Text>
              {dayBlock.exercises.map((exercise, index) => (
                <Text key={`${exercise.id || 'e'}-${index}`} style={styles.dayExercise}>
                  {exercise.exercise_name} - {exercise.set_count}x{exercise.rep_count}
                </Text>
              ))}
            </View>
          ))}
        </Card>
      ) : null}
    </AuthenticatedPage>
  );
};

const WorkoutLogScreen = ({ navigation }) => {
  const { api, user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const [exercises, setExercises] = useState([]);
  const [logs, setLogs] = useState([]);
  const [form, setForm] = useState({ muscle_group: '', exercise_id: '', workout_date: '', weight_kg: '', reps: '', note: '' });

  const categories = useMemo(
    () => [...new Set(exercises.map((item) => item.muscle_group).filter(Boolean))],
    [exercises]
  );

  const exerciseOptions = useMemo(() => {
    return exercises
      .filter((item) => !form.muscle_group || item.muscle_group === form.muscle_group)
      .map((item) => ({ value: String(item.id), label: item.name }));
  }, [exercises, form.muscle_group]);

  const load = async () => {
    try {
      const [exRes, logsRes] = await Promise.all([api.get('/api/workouts/exercises'), api.get('/api/workouts/logs')]);
      setExercises(exRes.data || []);
      setLogs(logsRes.data || []);
    } catch {
      Alert.alert('Hata', 'Workout verileri alinamadi.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const submit = async () => {
    if (!form.exercise_id) return Alert.alert('Uyari', 'Egzersiz secmelisin.');
    try {
      const normalizedDate = normalizeDateForApi(form.workout_date);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
        return Alert.alert('Uyari', 'Tarih formati gecersiz. Ornek: 2026-04-27 veya 27-04-2026');
      }
      await api.post('/api/workouts/log', {
        exercise_id: Number(form.exercise_id),
        workout_date: normalizedDate,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        reps: form.reps ? Number(form.reps) : null,
        note: form.note || null,
      });
      setForm({ muscle_group: '', exercise_id: '', workout_date: '', weight_kg: '', reps: '', note: '' });
      load();
    } catch {
      Alert.alert('Hata', 'Log kaydi basarisiz. Tarih alanini kontrol et.');
    }
  };

  const deleteLog = async (logId) => {
    Alert.alert('Kaydi Sil', 'Bu antrenman kaydini silmek istiyor musun?', [
      { text: 'Vazgec', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/api/workouts/log/${logId}`);
            setLogs((prev) => prev.filter((x) => x.id !== logId));
          } catch {
            Alert.alert('Hata', 'Kayit silinemedi.');
          }
        },
      },
    ]);
  };

  return (
    <AuthenticatedPage navigation={navigation} current="WorkoutLog" isPremium={isPremium} title="Antrenman Kayitlari">
      <Card>
        <DropdownField
          label="Kas Grubu"
          placeholder="Kas grubu sec"
          options={categories}
          value={form.muscle_group}
          onChange={(muscle_group) => setForm((p) => ({ ...p, muscle_group, exercise_id: '' }))}
        />
        <DropdownField
          label="Egzersiz"
          placeholder="Egzersiz sec"
          options={exerciseOptions}
          value={form.exercise_id}
          onChange={(exercise_id) => setForm((p) => ({ ...p, exercise_id }))}
        />
        <Text style={styles.metaText}>Kategori sec → egzersiz sec → kaydet.</Text>
        <TextInput style={styles.input} placeholder="Tarih (YYYY-MM-DD)" placeholderTextColor="#8bb3d8" value={form.workout_date} onChangeText={(v) => setForm((p) => ({ ...p, workout_date: v }))} />
        <TextInput style={styles.input} placeholder="Agirlik (kg)" placeholderTextColor="#8bb3d8" keyboardType="numeric" value={form.weight_kg} onChangeText={(v) => setForm((p) => ({ ...p, weight_kg: v }))} />
        <TextInput style={styles.input} placeholder="Tekrar" placeholderTextColor="#8bb3d8" keyboardType="numeric" value={form.reps} onChangeText={(v) => setForm((p) => ({ ...p, reps: v }))} />
        <TextInput style={styles.input} placeholder="Not" placeholderTextColor="#8bb3d8" value={form.note} onChangeText={(v) => setForm((p) => ({ ...p, note: v }))} />
        <PrimaryButton title="Kaydet" onPress={submit} />
      </Card>
      <Card>
        <Text style={[styles.sectionTitle, isPremium ? styles.sectionTitlePremium : null]}>Kayitlar</Text>
        {logs.slice(0, 15).map((log) => (
          <View key={`log-${log.id}`} style={styles.consultItem}>
            <Text style={styles.dayExercise}>
              {log.workout_date}: {log.exercise_name} ({log.reps || '-'} tekrar, {log.weight_kg || '-'} kg)
            </Text>
            <Pressable style={styles.logDeleteBtn} onPress={() => deleteLog(log.id)}>
              <Text style={styles.logDeleteBtnText}>Kaydi Sil</Text>
            </Pressable>
          </View>
        ))}
      </Card>
    </AuthenticatedPage>
  );
};

const BodyAnalysisScreen = ({ navigation }) => {
  const { api, apiBaseUrl, user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const [history, setHistory] = useState([]);
  const [photo, setPhoto] = useState(null);
  const [loading, setLoading] = useState(false);
  const latestAnalysis = history[0] || null;

  const loadHistory = async () => {
    try {
      const res = await api.get('/api/body-analysis/history');
      setHistory(res.data || []);
    } catch {
      Alert.alert('Hata', 'Analiz gecmisi alinamadi.');
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const pickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        return Alert.alert('Izin', 'Galeri izni gerekli. Ayarlardan izin verip tekrar dene.');
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: getImagePickerMediaTypes('images'),
        quality: 0.9,
        allowsEditing: false,
        selectionLimit: 1,
      });
      if (!result.canceled && result.assets?.[0]) {
        const raw = result.assets[0];
        const normalized = await manipulateAsync(
          raw.uri,
          [],
          { compress: 0.82, format: SaveFormat.JPEG }
        );
        setPhoto({
          ...raw,
          uri: normalized.uri,
          mimeType: 'image/jpeg',
          fileName: raw.fileName || `body-${Date.now()}.jpg`,
        });
      }
    } catch (e) {
      Alert.alert('Hata', `Fotograf secilemedi: ${e?.message || 'unable'}`);
    }
  };

  const uploadAnalysis = async () => {
    if (!photo) return;
    if (!isPremium && history.length >= 1) {
      Alert.alert('Bilgi', 'Standart pakette vucut analizi 1 kez kullanilabilir.');
      return;
    }
    setLoading(true);
    try {
      // Quick connectivity check to distinguish network issues from API errors.
      await api.get('/api/users/profile');

      const data = new FormData();
      const fileName = photo.fileName || `body-${Date.now()}.jpg`;
      const fileType = photo.mimeType || (fileName.endsWith('.png') ? 'image/png' : 'image/jpeg');
      let uploadUri = photo.uri;

      // Some Android devices return content:// URIs that fail in multipart upload.
      if (uploadUri.startsWith('content://')) {
        const cacheUri = `${FileSystem.cacheDirectory}body-upload-${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: uploadUri, to: cacheUri });
        uploadUri = cacheUri;
      }

      data.append('photo', {
        uri: uploadUri,
        name: fileName,
        type: fileType,
      });
      const authHeader = api.defaults.headers.common.Authorization;
      const response = await fetch(`${apiBaseUrl}/api/body-analysis/analyze`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: data,
      });

      const responseText = await response.text();
      let parsed = null;
      try {
        parsed = responseText ? JSON.parse(responseText) : null;
      } catch {
        parsed = null;
      }
      if (!response.ok) {
        throw {
          response: {
            data: parsed || { error: responseText || 'Analiz gonderilemedi.' },
            status: response.status,
          },
        };
      }
      setPhoto(null);
      loadHistory();
    } catch (e) {
      if (e.code === 'ECONNABORTED') {
        Alert.alert('Hata', 'Analiz suresi doldu. Tekrar dener misin?');
      } else if (!e.response) {
        Alert.alert('Hata', 'Network Error. Telefon ile PC ayni Wi-Fi aginda mi kontrol et.');
      } else {
        Alert.alert('Hata', e.response?.data?.details || e.response?.data?.error || e.message || 'Analiz gonderilemedi.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthenticatedPage navigation={navigation} current="BodyAnalysis" isPremium={isPremium} title="Vucut Analizi">
      <Card>
        {!isPremium && (
          <Text style={styles.metaText}>
            Standart hak: 1 analiz. Kalan hak: {Math.max(0, 1 - history.length)}
          </Text>
        )}
        {latestAnalysis?.analysis_result ? (
          <View style={styles.analysisSummary}>
            <Text style={styles.analysisSummaryTitle}>Son Analiz Yorumu</Text>
            <Text style={styles.analysisSummaryText}>{latestAnalysis.analysis_result}</Text>
          </View>
        ) : null}
        {photo ? <Image source={{ uri: photo.uri }} style={styles.preview} /> : null}
        <PrimaryButton title="Fotograf Sec" onPress={pickPhoto} />
        <PrimaryButton
          title={!isPremium && history.length >= 1 ? 'Hak bitti' : 'Analiz Et'}
          loading={loading}
          onPress={uploadAnalysis}
        />
      </Card>
      <Card>
        <Text style={[styles.sectionTitle, isPremium ? styles.sectionTitlePremium : null]}>Gecmis</Text>
        {history.map((item) => (
          <View key={`ana-${item.id}`} style={styles.analysisHistoryItem}>
            <Text style={styles.dayExercise}>
              BMI {item.bmi || '-'} - {item.body_type || 'Bilinmiyor'}
            </Text>
            {item.analysis_result ? (
              <Text style={styles.analysisHistoryText}>{item.analysis_result}</Text>
            ) : (
              <Text style={styles.analysisHistoryTextMuted}>
                Bu kayitta detayli analiz metni yok.
              </Text>
            )}
          </View>
        ))}
      </Card>
    </AuthenticatedPage>
  );
};

const NutritionScreen = ({ navigation }) => {
  const { api, user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [today, setToday] = useState({ calories: '', water_ml: '' });
  const [mealPlan, setMealPlan] = useState(null);
  const [insight, setInsight] = useState('');
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [insightLoading, setInsightLoading] = useState(false);
  const isPremium = Number(user?.is_premium) === 1;

  const load = async () => {
    if (!isPremium) return;
    try {
      const [oRes, tRes] = await Promise.all([api.get('/api/nutrition/overview'), api.get('/api/nutrition/today')]);
      setOverview(oRes.data);
      setToday({
        calories: String(tRes.data?.calories || ''),
        water_ml: String(tRes.data?.water_ml || ''),
      });
    } catch {
      Alert.alert('Hata', 'Beslenme verileri alinamadi.');
    }
  };

  const loadInsight = async () => {
    if (!isPremium) return;
    setInsightLoading(true);
    try {
      const res = await api.get('/api/nutrition/insight');
      setInsight(res.data?.insight || '');
    } catch {
      setInsight('');
    } finally {
      setInsightLoading(false);
    }
  };

  useEffect(() => {
    load();
    loadInsight();
  }, [isPremium]);

  const saveToday = async () => {
    setSaving(true);
    try {
      await api.put('/api/nutrition/today', {
        calories: today.calories ? Number(today.calories) : 0,
        water_ml: today.water_ml ? Number(today.water_ml) : 0,
      });
      Alert.alert('Basarili', 'Gunluk veri kaydedildi.');
    } catch {
      Alert.alert('Hata', 'Kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  const generateMealPlan = async () => {
    if (generating) return;
    setGenerating(true);
    try {
      const res = await api.post('/api/nutrition/meal-plan');
      setMealPlan(res.data);
      if (res.data?.insight) setInsight(res.data.insight);
    } catch {
      Alert.alert('Hata', 'Yemek listesi olusturulamadi.');
    } finally {
      setGenerating(false);
    }
  };

  const recommendedCalories = Number(overview?.recommendedCalories || 0);
  const recommendedWater = Number(overview?.recommendedWater || 0);
  const consumedCalories = Number(today.calories || 0);
  const consumedWater = Number(today.water_ml || 0);
  const caloriePercent = recommendedCalories > 0 ? Math.min(100, Math.round((Math.max(0, consumedCalories) / recommendedCalories) * 100)) : 0;
  const waterPercent = recommendedWater > 0 ? Math.min(100, Math.round((Math.max(0, consumedWater) / recommendedWater) * 100)) : 0;

  if (!isPremium) {
    return (
      <AuthenticatedPage navigation={navigation} current="Nutrition" isPremium={isPremium} title="Beslenme">
        <Card>
          <Text style={styles.metaText}>Bu ozellik premium uyelere aciktir.</Text>
        </Card>
      </AuthenticatedPage>
    );
  }

  return (
    <AuthenticatedPage navigation={navigation} current="Nutrition" isPremium={isPremium} title="Beslenme">
      <Card>
        <Text style={styles.metaText}>
          BMI: {overview?.bmi || '-'} ({overview?.label || '-'}) / Onerilen Kalori: {overview?.recommendedCalories || '-'} kcal / Onerilen Su:{' '}
          {overview?.recommendedWater || '-'} ml
        </Text>
        <Text style={styles.metaText}>
          Boy: {overview?.height_cm || '-'} cm, Kilo: {overview?.weight_kg || '-'} kg
        </Text>
        <Text style={styles.nutritionAiTitle}>AI Kisisel Beslenme Yorumu</Text>
        <Text style={styles.nutritionAiText}>
          {insightLoading ? 'AI yorum olusturuyor...' : insight || overview?.message || 'Yorum hazirlanamadi.'}
        </Text>
        <TextInput style={styles.input} placeholder="Gunluk kalori" placeholderTextColor="#8bb3d8" keyboardType="numeric" value={today.calories} onChangeText={(v) => setToday((p) => ({ ...p, calories: v }))} />
        <TextInput style={styles.input} placeholder="Gunluk su (ml)" placeholderTextColor="#8bb3d8" keyboardType="numeric" value={today.water_ml} onChangeText={(v) => setToday((p) => ({ ...p, water_ml: v }))} />
        <View style={styles.goalTrackWrap}>
          <Text style={styles.goalTrackLabel}>Kalori hedefi: %{caloriePercent}</Text>
          <View style={styles.goalTrackBar}>
            <View style={[styles.goalTrackFill, styles.goalTrackFillCalories, { width: `${caloriePercent}%` }]} />
          </View>
          <Text style={styles.goalTrackSub}>
            {consumedCalories || 0} / {recommendedCalories || 0} kcal
          </Text>
        </View>
        <View style={styles.goalTrackWrap}>
          <Text style={styles.goalTrackLabel}>Su hedefi: %{waterPercent}</Text>
          <View style={styles.goalTrackBar}>
            <View style={[styles.goalTrackFill, styles.goalTrackFillWater, { width: `${waterPercent}%` }]} />
          </View>
          <Text style={styles.goalTrackSub}>
            {consumedWater || 0} / {recommendedWater || 0} ml
          </Text>
        </View>
        <PrimaryButton title="Kaydet" onPress={saveToday} loading={saving} />
        <PrimaryButton
          title={generating ? 'AI Yemek Listesi Olusturuluyor...' : 'AI Yemek Listesi Olustur'}
          type="secondary"
          onPress={generateMealPlan}
          loading={generating}
        />
      </Card>
      {mealPlan ? (
        <Card>
          <Text style={[styles.sectionTitle, styles.sectionTitlePremium]}>AI Yemek Plani</Text>
          <Text style={styles.metaText}>Hedef toplam: {mealPlan.totalCalories || overview?.recommendedCalories || '-'} kcal</Text>
          {(mealPlan.mealPlan || []).map((meal, i) => (
            <View key={`meal-${i}`} style={styles.dayBlock}>
              <Text style={styles.dayTitle}>
                {meal.mealName} ({meal.totalCalories || 0} kcal)
              </Text>
              {(meal.items || []).map((it, idx) => (
                <Text key={`meal-item-${i}-${idx}`} style={styles.dayExercise}>
                  - {it.food} ({it.calories || 0} kcal)
                </Text>
              ))}
            </View>
          ))}
        </Card>
      ) : null}
    </AuthenticatedPage>
  );
};

const ExerciseLibraryScreen = ({ navigation }) => {
  const { user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const [searchText, setSearchText] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tum Hareketler');

  const categories = useMemo(() => ['Tum Hareketler', ...new Set(EXERCISES_LIBRARY.map((item) => item.category))], []);
  const filteredExercises = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return EXERCISES_LIBRARY.filter((item) => {
      const categoryMatch = activeCategory === 'Tum Hareketler' || item.category === activeCategory;
      const textMatch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.notes || '').toLowerCase().includes(query);
      return categoryMatch && textMatch;
    });
  }, [activeCategory, searchText]);

  if (!isPremium) {
    return (
      <AuthenticatedPage navigation={navigation} current="ExerciseLibrary" isPremium={isPremium} title="Hareket Kutuphanesi">
        <Card>
          <Text style={styles.metaText}>Bu ozellik premium uyelere aciktir.</Text>
        </Card>
      </AuthenticatedPage>
    );
  }

  return (
    <AuthenticatedPage navigation={navigation} current="ExerciseLibrary" isPremium={isPremium} title="Hareket Kutuphanesi">
      <Card>
        <Text style={styles.metaText}>Premium framework: kategori sec, ara ve videoyu ac.</Text>
        <TextInput
          style={styles.input}
          placeholder="Hareket ara (orn: squat, sirt, core)"
          placeholderTextColor="#b992e8"
          value={searchText}
          onChangeText={setSearchText}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.libraryFilterRow}>
          {categories.map((category) => (
            <Pressable
              key={category}
              onPress={() => setActiveCategory(category)}
              style={[styles.libraryFilterChip, activeCategory === category ? styles.libraryFilterChipActive : null]}
            >
              <Text style={[styles.libraryFilterChipText, activeCategory === category ? styles.libraryFilterChipTextActive : null]}>{category}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </Card>

      {filteredExercises.map((exercise) => (
        <ExerciseVideoCard key={exercise.id} exercise={exercise} />
      ))}

      {filteredExercises.length === 0 ? (
        <Card>
          <Text style={styles.metaText}>Filtreye uygun hareket bulunamadi.</Text>
        </Card>
      ) : null}
    </AuthenticatedPage>
  );
};

const ExpertConsultScreen = ({ navigation }) => {
  const { api, apiBaseUrl, user } = useAuth();
  const [history, setHistory] = useState([]);
  const [expertInbox, setExpertInbox] = useState([]);
  const [expertReplyMap, setExpertReplyMap] = useState({});
  const [message, setMessage] = useState('');
  const [media, setMedia] = useState(null);
  const [sending, setSending] = useState(false);
  const [newReplyHint, setNewReplyHint] = useState('');
  const isPremium = Number(user?.is_premium) === 1;
  const isExpert = Number(user?.is_expert) === 1;
  const knownFeedbackIdsRef = useRef(new Set());
  const historyInitializedRef = useRef(false);

  const loadHistory = async ({ notify = false } = {}) => {
    try {
      const res = await api.get('/api/expert-consult/mine');
      const rows = res.data || [];
      setHistory(rows);

      const repliedItems = rows.filter((item) => item.expert_feedback && String(item.expert_feedback).trim().length > 0);
      const currentIds = new Set(repliedItems.map((item) => item.id));
      const newReplyItems = repliedItems.filter((item) => !knownFeedbackIdsRef.current.has(item.id));

      if (notify && historyInitializedRef.current && newReplyItems.length > 0) {
        const count = newReplyItems.length;
        const latest = newReplyItems[0];
        const bodyText = count > 1 ? `${count} yeni uzman cevabi var.` : `Yeni cevap: ${String(latest.expert_feedback).slice(0, 80)}`;
        setNewReplyHint(bodyText);
        Alert.alert('Mesajiniz var', bodyText);
      }

      knownFeedbackIdsRef.current = currentIds;
      historyInitializedRef.current = true;
    } catch (e) {
      const detail = e?.response?.data?.error;
      const msg = detail
        ? `Uzman gecmisi alinamadi: ${detail}`
        : 'Sunucuya baglanamadi. Telefon ve bilgisayar ayni Wi-Fi aginda olmali; 5001 portu firewall tarafinda izinli olmali.';
      Alert.alert('Hata', msg);
    }
  };

  const loadExpertInbox = async () => {
    try {
      const res = await api.get('/api/expert-consult/expert/inbox');
      setExpertInbox(res.data || []);
    } catch {
      setExpertInbox([]);
    }
  };

  useEffect(() => {
    if (!isPremium && !isExpert) return;
    const boot = async () => {
      if (isExpert) {
        await loadExpertInbox();
      } else {
        await loadHistory({ notify: false });
      }
    };
    boot();
    const timer = setInterval(() => {
      if (isExpert) {
        loadExpertInbox();
      } else {
        loadHistory({ notify: true });
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [isPremium, isExpert]);

  const pickMedia = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (permission.status !== 'granted') {
      return Alert.alert('Izin', 'Galeri/Medya izni gerekli.');
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: getImagePickerMediaTypes('all'),
      quality: 0.8,
      allowsEditing: false,
      selectionLimit: 1,
    });
    if (!result.canceled) setMedia(result.assets[0]);
  };

  const submit = async () => {
    const normalizedMessage = message.trim();
    if (!normalizedMessage) return Alert.alert('Uyari', 'Mesaj yazmalisin.');
    if (normalizedMessage.length < 10) return Alert.alert('Uyari', 'Mesaj en az 10 karakter olmali.');
    if (sending) return;
    setSending(true);
    try {
      const data = new FormData();
      data.append('message', normalizedMessage);
      if (media) {
        let uploadUri = media.uri;
        const fallbackExt = media.type === 'video' ? 'mp4' : 'jpg';
        const fileName = media.fileName || `expert-${Date.now()}.${fallbackExt}`;
        const mimeType = media.mimeType || (media.type === 'video' ? 'video/mp4' : 'image/jpeg');
        if (uploadUri?.startsWith?.('content://')) {
          const targetExt = mimeType.includes('video') ? 'mp4' : 'jpg';
          const cacheUri = `${FileSystem.cacheDirectory}expert-upload-${Date.now()}.${targetExt}`;
          await FileSystem.copyAsync({ from: uploadUri, to: cacheUri });
          uploadUri = cacheUri;
        }
        data.append('media', {
          uri: uploadUri,
          name: fileName,
          type: mimeType,
        });
      }
      const authHeader = api.defaults.headers.common.Authorization;
      const response = await fetch(`${apiBaseUrl}/api/expert-consult/submit`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          ...(authHeader ? { Authorization: authHeader } : {}),
        },
        body: data,
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result?.error || 'Mesaj gonderilemedi.');
      }
      setMessage('');
      setMedia(null);
      await loadHistory({ notify: false });
      Alert.alert('Basarili', 'Mesajin uzmana iletildi.');
    } catch (e) {
      const detail = e?.response?.data?.error || e?.message;
      Alert.alert(
        'Hata',
        detail || 'Mesaj gonderilemedi. Ag baglantisini (LAN IP ve firewall) kontrol et.'
      );
    } finally {
      setSending(false);
    }
  };

  const submitExpertReply = async (consultationId) => {
    const feedback = (expertReplyMap[consultationId] || '').trim();
    if (feedback.length < 3) {
      return Alert.alert('Uyari', 'Uzman cevabi en az 3 karakter olmali.');
    }
    setSending(true);
    try {
      await api.post('/api/expert-consult/expert/reply', { consultationId, feedback });
      setExpertReplyMap((prev) => ({ ...prev, [consultationId]: '' }));
      await loadExpertInbox();
      Alert.alert('Basarili', 'Cevap kaydedildi.');
    } catch (e) {
      Alert.alert('Hata', e.response?.data?.error || 'Cevap kaydedilemedi.');
    } finally {
      setSending(false);
    }
  };

  const deleteExpertMessage = async (consultationId) => {
    Alert.alert('Mesaji Sil', 'Bu mesaji silmek istiyor musun?', [
      { text: 'Vazgec', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          setSending(true);
          try {
            await api.delete(`/api/expert-consult/expert/message/${consultationId}`);
            await loadExpertInbox();
            Alert.alert('Basarili', 'Mesaj silindi.');
          } catch (e) {
            Alert.alert('Hata', e.response?.data?.error || 'Mesaj silinemedi.');
          } finally {
            setSending(false);
          }
        },
      },
    ]);
  };

  if (!isPremium && !isExpert) {
    return (
      <AuthenticatedPage navigation={navigation} current="ExpertConsult" isPremium={isPremium} title="Uzmana Sor">
        <Card>
          <Text style={styles.metaText}>Bu ozellik premium uyeler ve uzman hesaplari icin aciktir.</Text>
        </Card>
      </AuthenticatedPage>
    );
  }

  if (isExpert) {
    return (
      <AuthenticatedPage navigation={navigation} current="ExpertConsult" isPremium={isPremium} title="Uzman Mesaj Kutusu">
        <Card>
          <PrimaryButton title="Listeyi Yenile" type="secondary" onPress={loadExpertInbox} loading={sending} />
          {expertInbox.length === 0 ? <Text style={styles.metaText}>Henuz mesaj yok.</Text> : null}
          {expertInbox.slice(0, 30).map((item) => (
            <View key={`expert-inbox-${item.id}`} style={styles.consultItem}>
              <Text style={styles.consultDate}>
                #{item.id} - {item.user_name} ({item.user_email})
              </Text>
              <Text style={styles.consultUserLine}>Kullanici: {item.message}</Text>
              <Text style={styles.metaText}>{item.expert_feedback ? 'Durum: ✅ Cevap verildi' : 'Durum: ⏳ Bekliyor'}</Text>
              {item.media_filename ? (
                String(item.media_mimetype || '').startsWith('image/') ? (
                  <Image
                    source={{ uri: `${apiBaseUrl}/uploads/expert-consult/${item.media_filename}` }}
                    style={styles.preview}
                  />
                ) : (
                  <Pressable
                    style={styles.logDeleteBtn}
                    onPress={() =>
                      RNLinking.openURL(`${apiBaseUrl}/uploads/expert-consult/${item.media_filename}`)
                    }
                  >
                    <Text style={styles.logDeleteBtnText}>Videoyu Ac</Text>
                  </Pressable>
                )
              ) : null}
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Uzman cevabini yaz..."
                placeholderTextColor="#b992e8"
                multiline
                value={expertReplyMap[item.id] ?? item.expert_feedback ?? ''}
                onChangeText={(v) => setExpertReplyMap((prev) => ({ ...prev, [item.id]: v }))}
              />
              <PrimaryButton
                title="Cevabi Gonder"
                loading={sending}
                onPress={() => submitExpertReply(item.id)}
              />
              <PrimaryButton
                title="Mesaji Sil"
                type="secondary"
                loading={sending}
                onPress={() => deleteExpertMessage(item.id)}
              />
            </View>
          ))}
        </Card>
      </AuthenticatedPage>
    );
  }

  return (
    <AuthenticatedPage navigation={navigation} current="ExpertConsult" isPremium={isPremium} title="Uzmana Sor">
      <Card>
        {newReplyHint ? <Text style={styles.newReplyBanner}>Mesajiniz var: {newReplyHint}</Text> : null}
        <Text style={styles.metaText}>Hizli cevap secenekleri:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickPromptRow}>
          {QUICK_EXPERT_PROMPTS.map((prompt) => (
            <Pressable key={prompt} onPress={() => setMessage(prompt)} style={styles.quickPromptChip}>
              <Text style={styles.quickPromptChipText}>{prompt}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <TextInput
          style={[styles.input, styles.textArea]}
          placeholder="Uzmanina sorunu yaz..."
          placeholderTextColor="#8bb3d8"
          multiline
          value={message}
          onChangeText={setMessage}
        />
        <Text style={styles.metaText}>
          {media ? `Medya secildi: ${media.fileName || media.uri?.split('/').pop() || 'dosya'}` : 'Istege bagli foto/video ekleyebilirsin.'}
        </Text>
        <PrimaryButton title={media ? 'Medyayi Degistir' : 'Medya Ekle'} type="secondary" onPress={pickMedia} />
        <PrimaryButton title="Gonder" loading={sending} onPress={submit} />
        <PrimaryButton title="Gecmisi Yenile" type="secondary" onPress={() => loadHistory({ notify: false })} />
      </Card>
      <Card>
        <Text style={[styles.sectionTitle, styles.sectionTitlePremium]}>Gecmis</Text>
        {history.length === 0 ? <Text style={styles.metaText}>Henuz mesaj yok.</Text> : null}
        {history.slice(0, 20).map((item) => (
          <View key={`consult-${item.id}`} style={styles.consultItem}>
            <Text style={styles.consultDate}>{new Date(item.created_at).toLocaleString('tr-TR')}</Text>
            <Text style={styles.consultUserLine}>Sen: {item.message}</Text>
            <Text style={styles.consultExpertLine}>Uzman: {item.expert_feedback || 'Henuz yanit yok'}</Text>
          </View>
        ))}
      </Card>
    </AuthenticatedPage>
  );
};

const ProfileScreen = ({ navigation }) => {
  const { api, user, refreshProfile } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const [form, setForm] = useState({
    name: '',
    gender: '',
    height_cm: '',
    weight_kg: '',
    age: '',
    experience_level: '',
    weekly_training_days: '',
    training_location: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/api/users/profile');
        const p = res.data;
        setForm({
          name: p.name || '',
          gender: p.gender || '',
          height_cm: p.height_cm ? String(p.height_cm) : '',
          weight_kg: p.weight_kg ? String(p.weight_kg) : '',
          age: p.age ? String(p.age) : '',
          experience_level: p.experience_level || '',
          weekly_training_days: p.weekly_training_days ? String(p.weekly_training_days) : '',
          training_location: p.training_location || '',
        });
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [api]);

  const save = async () => {
    setSaving(true);
    try {
      await api.put('/api/users/profile', {
        name: form.name || null,
        gender: form.gender || null,
        height_cm: form.height_cm ? Number(form.height_cm) : null,
        weight_kg: form.weight_kg ? Number(form.weight_kg) : null,
        age: form.age ? Number(form.age) : null,
        experience_level: isPremium ? form.experience_level || null : null,
        weekly_training_days: isPremium && form.weekly_training_days ? Number(form.weekly_training_days) : null,
        training_location: isPremium ? form.training_location || null : null,
      });
      await refreshProfile();
      Alert.alert('Basarili', 'Profil guncellendi.');
      navigation.navigate('Dashboard');
    } catch {
      Alert.alert('Hata', 'Profil kaydi basarisiz.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthenticatedPage navigation={navigation} current="Profile" isPremium={isPremium} title="Profil">
      {loading ? <ActivityIndicator color="#00e8ff" /> : null}
      <Card>
        <TextInput style={styles.input} placeholder="Ad Soyad" placeholderTextColor="#8bb3d8" value={form.name} onChangeText={(v) => setForm((p) => ({ ...p, name: v }))} />
        <ChoiceGroup label="Cinsiyet" options={GENDER_OPTIONS} value={form.gender} onChange={(gender) => setForm((p) => ({ ...p, gender }))} />
        <TextInput style={styles.input} placeholder="Boy (cm)" placeholderTextColor="#8bb3d8" keyboardType="numeric" value={form.height_cm} onChangeText={(v) => setForm((p) => ({ ...p, height_cm: v }))} />
        <TextInput style={styles.input} placeholder="Kilo (kg)" placeholderTextColor="#8bb3d8" keyboardType="numeric" value={form.weight_kg} onChangeText={(v) => setForm((p) => ({ ...p, weight_kg: v }))} />
        <TextInput style={styles.input} placeholder="Yas" placeholderTextColor="#8bb3d8" keyboardType="numeric" value={form.age} onChangeText={(v) => setForm((p) => ({ ...p, age: v }))} />
        {isPremium ? (
          <>
            <ChoiceGroup label="Deneyim Seviyesi" options={EXPERIENCE_OPTIONS} value={form.experience_level} onChange={(experience_level) => setForm((p) => ({ ...p, experience_level }))} />
            <ChoiceGroup label="Haftalik Gun" options={TRAINING_DAYS_OPTIONS} value={form.weekly_training_days} onChange={(weekly_training_days) => setForm((p) => ({ ...p, weekly_training_days }))} />
            <ChoiceGroup label="Antrenman Yeri" options={TRAINING_LOCATION_OPTIONS} value={form.training_location} onChange={(training_location) => setForm((p) => ({ ...p, training_location }))} />
          </>
        ) : null}
        <PrimaryButton title="Kaydet" loading={saving} onPress={save} />
      </Card>
    </AuthenticatedPage>
  );
};

const RootNavigator = () => {
  const { isAuthenticated, loading } = useAuth();
  const linking = useMemo(
    () => ({
      prefixes: [ExpoLinking.createURL('/'), 'adaptai://'],
      config: {
        screens: {
          MobileExpertReply: 'expert-reply',
          Home: 'home',
          Login: 'login',
        },
      },
    }),
    []
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.loaderWrap}>
        <ActivityIndicator size="large" color="#00d9ff" />
      </SafeAreaView>
    );
  }

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {isAuthenticated ? (
          <>
            <Stack.Screen name="Dashboard" component={DashboardScreen} />
            <Stack.Screen name="Programs" component={ProgramsScreen} />
            <Stack.Screen name="ProgramDetail" component={ProgramDetailScreen} />
            <Stack.Screen name="WorkoutLog" component={WorkoutLogScreen} />
            <Stack.Screen name="BodyAnalysis" component={BodyAnalysisScreen} />
            <Stack.Screen name="Nutrition" component={NutritionScreen} />
            <Stack.Screen name="ExerciseLibrary" component={ExerciseLibraryScreen} />
            <Stack.Screen name="ExpertConsult" component={ExpertConsultScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="MobileExpertReply" component={MobileExpertReplyScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="PremiumPayment" component={PremiumPaymentScreen} />
            <Stack.Screen name="PremiumRegister" component={PremiumRegisterScreen} />
            <Stack.Screen name="MobileExpertReply" component={MobileExpertReplyScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default function App() {
  const publishableKey = process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || '';
  return (
    <StripeProvider publishableKey={publishableKey} merchantIdentifier="merchant.com.adaptai.mobile">
      <AuthProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </AuthProvider>
    </StripeProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#000000' },
  bgGrid: { ...StyleSheet.absoluteFillObject, opacity: 0.26, backgroundColor: '#000000' },
  content: { flexGrow: 1, padding: 16, gap: 12 },
  menuBar: {
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 2,
    gap: 8,
    alignItems: 'center',
  },
  menuBarPremium: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(192,38,255,0.2)',
  },
  menuChip: {
    borderRadius: 9,
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.28)',
    backgroundColor: 'rgba(0,255,255,0.05)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignSelf: 'flex-start',
    minHeight: 34,
    justifyContent: 'center',
  },
  menuChipActive: {
    backgroundColor: 'rgba(0,255,255,0.2)',
    borderColor: '#00e7ff',
  },
  menuChipPremium: {
    borderColor: 'rgba(192,38,255,0.45)',
    backgroundColor: 'rgba(192,38,255,0.1)',
  },
  menuChipActivePremium: {
    backgroundColor: 'rgba(192,38,255,0.26)',
    borderColor: '#d750ff',
  },
  menuChipText: {
    color: '#bceaff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  menuChipTextActive: { color: '#00f0ff' },
  menuChipTextPremium: { color: '#efbbff' },
  menuChipTextActivePremium: { color: '#ffe7ff' },
  brand: { color: '#2bdfff', fontSize: 40, fontWeight: '700', marginTop: 16, textTransform: 'uppercase' },
  homeLogo: {
    width: 180,
    height: 180,
    borderRadius: 18,
    alignSelf: 'center',
    marginTop: 6,
    marginBottom: 6,
    shadowColor: '#00e7ff',
    shadowOpacity: 0.35,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  authLogo: {
    width: 110,
    height: 110,
    borderRadius: 14,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 6,
    shadowColor: '#00e7ff',
    shadowOpacity: 0.3,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  headerLogo: {
    width: 76,
    height: 76,
    borderRadius: 12,
    marginBottom: 8,
    alignSelf: 'center',
  },
  subtitle: { color: '#a8bde0', fontSize: 15, lineHeight: 22, marginBottom: 8, textAlign: 'center' },
  card: {
    backgroundColor: 'rgba(10, 10, 26, 0.9)',
    borderColor: '#00d9ff',
    borderWidth: 1.2,
    borderRadius: 14,
    padding: 14,
    gap: 10,
  },
  cardPremium: {
    borderColor: '#c026ff',
    backgroundColor: 'rgba(34, 12, 56, 0.95)',
    shadowColor: '#c026ff',
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  standardPackageCard: {
    borderColor: '#00f1ff',
    shadowColor: '#00e7ff',
    shadowOpacity: 0.28,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  packageTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  activePill: {
    backgroundColor: '#00efff',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  activePillText: {
    color: '#001018',
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.4,
  },
  standardPackageHint: {
    color: 'rgba(220,245,255,0.8)',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 6,
  },
  premiumPackageCard: {
    borderColor: '#cf39ff',
    borderWidth: 1.4,
    backgroundColor: 'rgba(38, 11, 60, 0.95)',
    shadowColor: '#c026ff',
    shadowOpacity: 0.32,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  sectionTitle: { color: '#00e8ff', fontSize: 17, fontWeight: '700', textTransform: 'uppercase' },
  sectionTitlePremium: { color: '#e8a2ff' },
  premiumTitle: { color: '#ee72ff' },
  premiumPackageHint: {
    color: 'rgba(243, 193, 255, 0.88)',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 6,
  },
  premiumActivePill: {
    backgroundColor: '#f06bff',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  premiumActivePillText: {
    color: '#21002e',
    fontWeight: '800',
    fontSize: 11,
    letterSpacing: 0.4,
  },
  homePackageTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: '#8efbff',
    textTransform: 'uppercase',
    textShadowColor: 'rgba(0, 231, 255, 0.55)',
    textShadowRadius: 10,
  },
  homePackageTitlePremium: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 1.2,
    color: '#ff8cff',
    textTransform: 'uppercase',
    textShadowColor: 'rgba(214, 70, 255, 0.6)',
    textShadowRadius: 12,
  },
  listItem: { color: '#d1def7', fontSize: 14, borderBottomWidth: 1, borderBottomColor: 'rgba(0, 255, 255, 0.1)', paddingBottom: 8 },
  listItemLast: { borderBottomWidth: 0 },
  pageHeader: {
    marginTop: 4,
    marginBottom: 2,
    alignItems: 'center',
  },
  pageTitle: {
    color: '#00f0ff',
    fontSize: 20,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  pageTitlePremium: {
    color: '#e987ff',
    textShadowColor: 'rgba(192,38,255,0.45)',
    textShadowRadius: 12,
  },
  pageSubtitle: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 12,
    marginTop: 3,
    letterSpacing: 0.6,
  },
  pageSubtitlePremium: {
    color: 'rgba(244,200,255,0.82)',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.4)',
    borderRadius: 10,
    backgroundColor: 'rgba(0,255,255,0.06)',
    color: '#eef5ff',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  premiumPageTitle: {
    color: '#e987ff',
    fontSize: 22,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    textShadowColor: 'rgba(192,38,255,0.42)',
    textShadowRadius: 12,
  },
  premiumLead: {
    color: 'rgba(244,200,255,0.82)',
    fontSize: 13,
    lineHeight: 20,
    marginTop: -4,
    marginBottom: 2,
  },
  premiumFormCard: {
    borderColor: '#c026ff',
    borderWidth: 1.4,
    backgroundColor: 'rgba(34, 12, 56, 0.95)',
    shadowColor: '#c026ff',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  premiumInput: {
    borderWidth: 1,
    borderColor: 'rgba(192,38,255,0.45)',
    borderRadius: 10,
    backgroundColor: 'rgba(192,38,255,0.09)',
    color: '#f3e6ff',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  preview: { width: '100%', height: 180, borderRadius: 10 },
  choiceGroup: { gap: 8 },
  choiceLabel: { color: '#d9e6ff', fontSize: 13 },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choiceChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.45)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    backgroundColor: 'rgba(0,255,255,0.05)',
  },
  choiceChipSelected: { backgroundColor: '#00d8f8', borderColor: '#00d8f8' },
  choiceChipText: { color: '#dff5ff', fontSize: 13, fontWeight: '600' },
  choiceChipTextSelected: { color: '#00131f' },
  dropdownField: { gap: 8 },
  dropdownTrigger: {
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.4)',
    borderRadius: 10,
    backgroundColor: 'rgba(0,255,255,0.06)',
    minHeight: 42,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownTriggerText: {
    color: '#dff5ff',
    fontSize: 14,
    flex: 1,
    marginRight: 8,
  },
  dropdownArrow: {
    color: '#8fd9ff',
    fontSize: 12,
  },
  dropdownMenu: {
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.25)',
    borderRadius: 10,
    backgroundColor: '#081326',
    maxHeight: 180,
    overflow: 'hidden',
  },
  dropdownScroll: { maxHeight: 180 },
  dropdownItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,255,255,0.08)',
  },
  dropdownItemSelected: {
    backgroundColor: 'rgba(0,216,248,0.22)',
  },
  dropdownItemText: {
    color: '#dff5ff',
    fontSize: 14,
  },
  dropdownItemTextSelected: {
    color: '#00ecff',
    fontWeight: '700',
  },
  button: { borderRadius: 10, paddingVertical: 12, alignItems: 'center', marginTop: 8 },
  buttonPrimary: { backgroundColor: '#00d8f8' },
  buttonSecondary: { backgroundColor: '#f5f8ff', borderWidth: 1, borderColor: '#00d8f8' },
  buttonPremium: {
    backgroundColor: '#d52cff',
    borderWidth: 1.3,
    borderColor: '#ff74ff',
    shadowColor: '#c026ff',
    shadowOpacity: 0.45,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  buttonPressed: { opacity: 0.85 },
  buttonDisabled: { opacity: 0.5 },
  buttonTextLight: { color: '#001629', fontSize: 15, fontWeight: '700' },
  buttonTextDark: { color: '#081226', fontSize: 15, fontWeight: '700' },
  linkText: { color: '#8fd9ff', marginTop: 8, textAlign: 'center', fontSize: 16 },
  errorText: { color: '#ff8f8f', fontSize: 14 },
  metaText: { color: '#bad5f1', fontSize: 13, lineHeight: 19 },
  listRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: 'rgba(0,255,255,0.12)' },
  listRowTitle: { color: '#e6f8ff', fontWeight: '700', fontSize: 15 },
  listRowSub: { color: '#9fc4df', fontSize: 12, marginTop: 2 },
  dayBlock: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: 'rgba(0,255,255,0.14)' },
  dayTitle: { color: '#9fdfff', fontWeight: '700', marginBottom: 6 },
  dayExercise: { color: '#d7e9f9', marginBottom: 4, fontSize: 13 },
  libraryFilterRow: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 6,
  },
  libraryFilterChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(192,38,255,0.45)',
    backgroundColor: 'rgba(192,38,255,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  libraryFilterChipActive: {
    borderColor: '#eb8fff',
    backgroundColor: 'rgba(216,89,255,0.28)',
  },
  libraryFilterChipText: {
    color: '#efbbff',
    fontWeight: '700',
    fontSize: 12,
  },
  libraryFilterChipTextActive: {
    color: '#fff1ff',
  },
  exerciseCard: {
    paddingTop: 10,
  },
  videoThumbWrap: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(192,38,255,0.3)',
    backgroundColor: 'rgba(18,8,28,0.9)',
    minHeight: 188,
    justifyContent: 'center',
    marginBottom: 8,
  },
  videoThumb: {
    width: '100%',
    height: 188,
  },
  videoLoader: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 6, 18, 0.65)',
    gap: 7,
  },
  videoLoaderText: {
    color: '#e9beff',
    fontSize: 12,
    fontWeight: '600',
  },
  quickPromptRow: {
    gap: 8,
    paddingBottom: 2,
    paddingRight: 6,
  },
  quickPromptChip: {
    borderWidth: 1,
    borderColor: 'rgba(192,38,255,0.45)',
    backgroundColor: 'rgba(192,38,255,0.1)',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  quickPromptChipText: {
    color: '#e9beff',
    fontSize: 12,
    fontWeight: '700',
  },
  consultItem: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(192,38,255,0.22)',
    paddingTop: 8,
    marginTop: 6,
    gap: 3,
  },
  consultDate: {
    color: '#bfa4d9',
    fontSize: 11,
  },
  consultUserLine: {
    color: '#ece1ff',
    fontSize: 13,
    lineHeight: 18,
  },
  consultExpertLine: {
    color: '#d4b6ff',
    fontSize: 13,
    lineHeight: 18,
  },
  newReplyBanner: {
    borderWidth: 1,
    borderColor: 'rgba(235,143,255,0.8)',
    backgroundColor: 'rgba(192,38,255,0.2)',
    color: '#ffe8ff',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  nutritionAiTitle: {
    color: '#eeb6ff',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  nutritionAiText: {
    color: '#e6d4ff',
    fontSize: 13,
    lineHeight: 19,
    backgroundColor: 'rgba(192,38,255,0.09)',
    borderWidth: 1,
    borderColor: 'rgba(192,38,255,0.25)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  goalTrackWrap: {
    marginTop: 2,
    marginBottom: 2,
  },
  goalTrackLabel: {
    color: '#efc0ff',
    fontSize: 12,
    fontWeight: '700',
  },
  goalTrackBar: {
    marginTop: 6,
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  goalTrackFill: {
    height: '100%',
    borderRadius: 999,
  },
  goalTrackFillCalories: {
    backgroundColor: '#ff7ef5',
  },
  goalTrackFillWater: {
    backgroundColor: '#60d7ff',
  },
  goalTrackSub: {
    color: '#c3d8f3',
    fontSize: 12,
    marginTop: 4,
  },
  analysisSummary: {
    borderWidth: 1,
    borderColor: 'rgba(0,255,255,0.25)',
    borderRadius: 10,
    padding: 10,
    backgroundColor: 'rgba(0,255,255,0.04)',
    marginBottom: 4,
  },
  analysisSummaryTitle: {
    color: '#00f0ff',
    fontWeight: '700',
    marginBottom: 6,
    fontSize: 13,
    textTransform: 'uppercase',
  },
  analysisSummaryText: {
    color: '#d8e9ff',
    lineHeight: 19,
    fontSize: 13,
  },
  analysisHistoryItem: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,255,255,0.12)',
    paddingTop: 8,
    marginTop: 6,
  },
  analysisHistoryText: {
    color: '#bdd8f5',
    fontSize: 12,
    lineHeight: 18,
  },
  analysisHistoryTextMuted: {
    color: '#8ca8c5',
    fontSize: 12,
    fontStyle: 'italic',
  },
  logDeleteBtn: {
    marginTop: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255,130,130,0.6)',
    backgroundColor: 'rgba(120,20,30,0.35)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  logDeleteBtnText: {
    color: '#ffd3d3',
    fontSize: 12,
    fontWeight: '700',
  },
  loaderWrap: { flex: 1, backgroundColor: '#071126', justifyContent: 'center', alignItems: 'center' },
});
