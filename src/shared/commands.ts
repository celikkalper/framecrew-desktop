import type { Lang } from './strings';

/** What the office understands in the chat (the "Commands" table of its CLAUDE.md), as buttons. A text that ends with a colon waits for the user's own words. */
/** Where a channel publishes, as the office screen has it open. */
export const places = ['youtube', 'instagram', 'tiktok'] as const;
export type Place = (typeof places)[number];
export interface Command { id: string; text: Record<Lang, string>; meaning: Record<Lang, string> }
export interface CommandGroup { name: Record<Lang, string>; commands: Command[] }

const command = (id: string, tr: string, en: string, trMeaning: string, enMeaning: string): Command => ({ id, text: { tr, en }, meaning: { tr: trMeaning, en: enMeaning } });

export const setupOffice = command('setup', 'Ofisi kur', 'Set up office', 'Ajanları ve ayarları hazırlar', 'Prepares the agents and the settings');
export const goOn = command('goOn', 'Devam et', 'Continue', 'Kaldığı yerden sürdürür', 'Goes on where it stopped');
/** What to do with a Place alone; everything else fits all of them. */
const placeOf: Record<string, Place> = {
  ...Object.fromEntries(['video', 'script', 'shorts', 'study', 'results', 'newChannel', 'oldChannel', 'analysis', 'document', 'plan', 'youtube'].map((id) => [id, 'youtube' as const])),
  ...Object.fromEntries(['instagram', 'instagramResearch', 'instagramTrends', 'post', 'fromVideo', 'instagramAccount'].map((id) => [id, 'instagram' as const])),
  ...Object.fromEntries(['tiktok', 'tiktokResearch', 'tiktokTrends', 'tiktokPost', 'tiktokFromVideo', 'tiktokAccount'].map((id) => [id, 'tiktok' as const])),
};
const video = command('video', 'Yeni video', 'New video', 'Fikirden yükleme paketine kadar', 'From the idea to the upload package');
const short = command('short', 'Yeni kısa video:', 'New short:', 'Konudan paylaşmaya hazır dikey videoya; konusunu yaz', 'From a topic to a vertical video, ready to post; write its topic');

export const commandGroups: CommandGroup[] = [
  { name: { tr: 'Video', en: 'Video' }, commands: [
    video, short,
    command('script', 'Yeni senaryo:', 'New script:', 'Yalnızca araştırma ve senaryo; konusunu yaz', 'Research and script only; write its topic'),
    command('shorts', 'Videodan kısalar', 'Shorts from video', 'Bitmiş uzun videodan 2-5 kısa video', '2-5 Shorts from a finished long video'),
    command('study', 'Videoyu incele:', 'Study video:', 'Beğendiğin bir videonun ritmini ölçer; linkini ya da dosyasını yaz', 'Measures the rhythm of a video you like; add its link or file'),
    command('results', 'Video sonucu', 'Video results', 'Studio verisinden ve yorumlardan dersler', 'Lessons from Studio data and comments'),
  ] },
  { name: { tr: 'Kanal', en: 'Channel' }, commands: [
    command('newChannel', 'Yeni kanal kur', 'New channel', 'Niş, isim, marka ve ilk video planı', 'Niche, name, brand and the first video plan'),
    command('oldChannel', 'Mevcut kanalı bağla', 'Connect existing channel', 'Var olan kanalını inceler, dosyalarını çıkarır', 'Reviews a channel you have and writes its files'),
    command('analysis', 'Kanal analizi', 'Channel analysis', 'Pazar ve rakip araştırması', 'Research of the market and the competitors'),
    command('document', 'Hazır doküman ekle', 'Add existing document', 'Elindeki planı kanal dosyalarına böler', 'Splits a plan you have into the channel files'),
  ] },
  { name: { tr: 'Plan ve görünüm', en: 'Plan and look' }, commands: [
    command('plan', 'Kanal planı', 'Channel plan', 'Boş yayın günlerine fikir yerleştirir', 'Puts ideas on the free publish days'),
    command('calendar', 'Takvimi doldur', 'Fill the calendar', 'Plandaki tarihleri takvime alır', 'Brings the dates of the plan into the calendar'),
    command('palette', 'Palet:', 'Palette:', 'Renkleri belirler; Color Hunt linki ya da renk kodları yaz', 'Sets the colours; add a Color Hunt link or colour codes'),
  ] },
  { name: { tr: 'Instagram', en: 'Instagram' }, commands: [
    command('instagram', "Instagram'ı kur", 'Set up Instagram', 'Profil, konular, görünüm ve ilk fikirler', 'Profile, themes, look and the first ideas'),
    command('instagramResearch', 'Instagram niş araştırması', 'Instagram niche research', 'Niş, benzer hesaplar, trendler ve gönderi fikirleri', 'Niche, similar accounts, trends and post ideas'),
    command('instagramTrends', 'Instagram trendleri', 'Instagram trends', 'Nişinde şu an öne çıkanlar ve yeni fikirler', 'What stands out in your niche now, and new ideas'),
    command('post', 'Yeni gönderi:', 'New post:', 'Kaydırmalı gönderi, tek görsel ya da hikâye; konusunu yaz', 'A carousel, single picture or story; write its topic'),
    command('fromVideo', 'Videodan Instagram', 'Instagram from video', 'Bitmiş videodan gönderi ve hikâyeler', 'Posts and stories from a finished video'),
  ] },
  { name: { tr: 'TikTok', en: 'TikTok' }, commands: [
    command('tiktok', "TikTok'u kur", 'Set up TikTok', 'Profil, konular, görünüm ve ilk fikirler', 'Profile, themes, look and the first ideas'),
    command('tiktokResearch', 'TikTok niş araştırması', 'TikTok niche research', 'Niş, benzer hesaplar, trendler ve gönderi fikirleri', 'Niche, similar accounts, trends and post ideas'),
    command('tiktokTrends', 'TikTok trendleri', 'TikTok trends', 'Nişinde şu an öne çıkanlar ve yeni fikirler', 'What stands out in your niche now, and new ideas'),
    command('tiktokPost', 'Yeni TikTok gönderisi:', 'New TikTok post:', 'Kaydırmalı gönderi ya da tek görsel; konusunu yaz', 'A carousel or single picture; write its topic'),
    command('tiktokFromVideo', 'Videodan TikTok', 'TikTok from video', 'Bitmiş videodan kısa videolar ve gönderi', 'Short videos and a post from a finished video'),
  ] },
  { name: { tr: 'Bağlantılar', en: 'Connections' }, commands: [
    command('youtube', "YouTube'u bağla", 'Connect YouTube', 'Otomatik yükleme ve kendi kanal verin için', 'For automatic upload and your own channel data'),
    command('instagramAccount', "Instagram'ı bağla", 'Connect Instagram', 'Onayladığın gönderiyi ofis paylaşır', 'The office posts what you approved'),
    command('tiktokAccount', "TikTok'u bağla", 'Connect TikTok', 'Hesabın istatistiklerini ofiste gösterir', 'Shows the numbers of the account in the office'),
    command('phone', 'Telefon bildirimlerini aç', 'Turn on phone notifications', 'Yayın saati ve bekleyen onay telefonuna gelir', 'Publish times and waiting approvals on your phone'),
  ] },
  { name: { tr: 'Ofis', en: 'Office' }, commands: [
    command('settings', 'Ofis ayarları', 'Office settings', 'Seslendirme, görsel, klip ve müzik araçları', 'The tools for voice, pictures, clips and music'),
    command('back', 'Geri al', 'Go back', 'İşi önceki bir aşamaya döndürür', 'Takes the job back to an earlier stage'),
  ] },
];

/** What the office page tells: "instagram videos" is the Instagram side of a channel that also has videos. An older office tells nothing. */
export interface Side { places: Place[]; videos: boolean }
export const sideFrom = (told: unknown): Side => {
  const words = typeof told === 'string' ? told.split(' ') : [];
  return { places: places.filter((place) => words.includes(place)), videos: words.includes('videos') || words.includes('youtube') };
};

const fits = ({ places: open, videos }: Side, { id }: Command) => {
  const place = placeOf[id];
  return !open.length || !place || (open.includes(place) && (videos || !/fromVideo/i.test(id)));
};
/** The list for what is open on the screen; without that all of it. */
export const groupsFor = (side: Side): CommandGroup[] => commandGroups.map((group) => ({ ...group, commands: group.commands.filter((one) => fits(side, one)) })).filter(({ commands }) => commands.length);

/** The commands that the office page may put into the chat's box. Nothing is sent: the user presses Send. */
export const setUps = ['newChannel', 'youtube', 'instagram', 'tiktok'] as const;
export type SetUp = (typeof setUps)[number];
export const isSetUp = (value: unknown): value is SetUp => setUps.includes(value as SetUp);
export const setUpCommand = (id: SetUp) => byId(id);

/** Always in sight; the rest is in the list. */
export const mainCommands = [video, short, goOn];
const byId = (id: string) => commandGroups.flatMap(({ commands }) => commands).find((one) => one.id === id)!;
export const mainFor = ({ places: open }: Side): Command[] => {
  if (!open.length || open.includes('youtube')) return mainCommands;
  // Both of them open at once means that there is no profile yet.
  return open.length > 1 ? [byId('instagram'), byId('tiktok'), goOn] : [byId(open[0] === 'tiktok' ? 'tiktokPost' : 'post'), short, goOn];
};

/** These are about the office, all channels, a new channel or the job that runs. */
const general = new Set(['setup', 'goOn', 'newChannel', 'oldChannel', 'calendar', 'phone', 'settings', 'back']);

/** Longest first, so that "Yeni video" does not match in front of a longer one. */
const texts = (lang: Lang) => [setupOffice, goOn, ...commandGroups.flatMap(({ commands }) => commands)].map(({ text }) => text[lang]).sort((a, b) => b.length - a.length);

const word = { tr: 'kanal', en: 'channel' };
const tag = / ?\((?:kanal|channel): [^()]*\)/;
/** "(channel: Bread Lab)", so the agents do not have to guess. */
const tagOf = (channel: string, lang: Lang) => ` (${word[lang]}: ${channel.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim()})`;

/** What waits in the box of a chat begun on a channel's card. */
export const forCard = (channel: string, lang: Lang) => `${tagOf(channel, lang).trim()} `;

/** The channel that a text names this way. */
export const channelIn = (text: string) => /\((?:kanal|channel): ([^()]+)\)/.exec(text)?.[1]?.trim() ?? null;

/** Another channel was opened on the screen: a command that waits in the box is now for that one, and with '' for none. */
export const forChannel = (draft: string, channel: string | null, lang: Lang) => (channel === '' ? draft.replace(tag, '') : channel ? draft.replace(tag, (old) => (old.startsWith(' ') ? tagOf(channel, lang) : tagOf(channel, lang).trim())) : draft);

/** The draft with this command in front: it takes the place of another command, and the user's own words stay. */
export function withCommand(draft: string, { id, text }: Command, lang: Lang, channel: string | null = null): string {
  const written = draft.trim().replace(tag, '').trim();
  const before = texts(lang).find((known) => written.startsWith(known) && (known.endsWith(':') || /^(\s|$)/.test(written.slice(known.length))));
  const own = written.slice(before?.length ?? 0).trim();
  const topic = text[lang].endsWith(':');
  const command = `${text[lang].replace(/:$/, '')}${channel && !general.has(id) ? tagOf(channel, lang) : ''}${topic ? ':' : ''}`;
  return own || topic ? `${command} ${own}` : command;
}
