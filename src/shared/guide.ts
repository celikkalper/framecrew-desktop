import type { Lang } from './strings';

/** How things are done, for Settings → How to use. `**…**` is the name of a button or the text to write in the chat. */
export interface GuideTopic { id: string; title: Record<Lang, string>; steps: Record<Lang, string[]> }
const topic = (id: string, tr: string, en: string, trSteps: string[], enSteps: string[]): GuideTopic => ({ id, title: { tr, en }, steps: { tr: trSteps, en: enSteps } });

export const guide: GuideTopic[] = [
  topic('chat', 'Sohbet açma ve ajanlarla konuşma', 'Open a chat and talk to the agents', [
    'Üst sıradaki **Sohbet** düğmesine bas, **Claude Code** ya da **Antigravity**\'yi seç.',
    '**Yeni sohbet**\'e bas. İlk seferde araç giriş ister; tarayıcıda kendi hesabınla onayla.',
    'Alttaki kutuya ne istediğini yaz, **Gönder**\'e bas. Hazır işler **Tüm komutlar** listesindedir.',
    'Araç bir şey sorarsa **↑ ↓** ile seçeneğe gel, **Seç**\'e bas.',
  ], [
    'Press **Chat** in the top row and choose **Claude Code** or **Antigravity**.',
    'Press **New chat**. The first time the tool asks you to sign in; confirm in the browser with your own account.',
    'Write what you want in the box below and press **Send**. Ready-made jobs are under **All commands**.',
    'When the tool asks something, go to the option with **↑ ↓** and press **Choose**.',
  ]),
  topic('channel', 'Kanal kurma ya da var olanı ekleme', 'Set up a channel or add one you have', [
    'Yeni kanal için sohbete **Yeni kanal kur** yaz: niş, isim, marka ve ilk fikirler sırayla gelir.',
    'YouTube\'da kanalın varsa **Mevcut kanalı bağla** yaz ve bağlantısını ver.',
    'Yalnızca Instagram için **Instagram\'ı kur**, TikTok için **TikTok\'u kur** yaz. Önce nişe bakmak için **Instagram niş araştırması** ya da **TikTok niş araştırması**.',
  ], [
    'For a new channel write **New channel** in the chat: niche, name, brand and the first ideas come one after another.',
    'If you have a channel on YouTube, write **Connect existing channel** and give its link.',
    'For Instagram alone write **Set up Instagram**, for TikTok **Set up TikTok**. To look at the niche first: **Instagram niche research** or **TikTok niche research**.',
  ]),
  topic('video', 'Video yapma', 'Make a video', [
    'Ofis ekranında kanalı seç, sohbete **Yeni video** yaz.',
    'Fikri, senaryoyu ve üretimi sırayla onayla. Kredi harcayan işler üretim onayından sonra başlar.',
    'Bitmiş videoyu izle; beğenmediğin yeri sohbete yaz, düzeltilsin.',
    'Kısa video için **Yeni kısa video:** yazıp konuyu ekle. Bitmiş bir videodan kısa çıkarmak için **Videodan kısalar** yaz.',
    'Yarım kalan işi **Devam et** sürdürür.',
  ], [
    'Choose the channel on the office screen and write **New video** in the chat.',
    'Approve the idea, the script and the production in turn. Work that costs credits starts after the production approval.',
    'Watch the finished video; write in the chat what you do not like and it is changed.',
    'For a short video write **New short:** and add the topic. To cut Shorts from a finished video write **Shorts from video**.',
    '**Continue** goes on with a job that stopped.',
  ]),
  topic('approvals', 'Onay verme', 'Give an approval', [
    'Onay bekleyen kanalın kenarı yanıp söner, pencere kapalıysa bildirim gelir.',
    'Kanalı aç, karttaki seçeneklerden birine bas. Değişiklik istiyorsan ne istediğini yaz.',
    'Fikir ve senaryo sorulmadan geçsin istersen **Ayarlar → Genel → Otomatik ilerleme**\'den aç.',
  ], [
    'The frame of a channel that waits for you blinks, and with the window closed you get a notification.',
    'Open the channel and press one of the options on the card. If you want a change, write what it is.',
    'To let idea and script pass without asking, turn it on under **Settings → General → Automatic progress**.',
  ]),
  topic('files', 'Videoları, resimleri ve sesleri bulma', 'Find videos, pictures and sounds', [
    'Ofis ekranındaki **Medya** bölümü seçili kanalın dosyalarını gösterir; büyütmek için üstüne bas.',
    'Üst sıradaki **klasör simgesi** son biten videoların ve kanalların klasörlerini açar.',
  ], [
    '**Media** on the office screen shows the files of the chosen channel; press one to enlarge it.',
    'The **folder icon** in the top row opens the folders of the videos finished last and of the channels.',
  ]),
  topic('calendar', 'Takvimi kullanma', 'Use the calendar', [
    'Üst sıradaki **Takvim**\'e bas. **Ay**, **Hafta**, **Gün** ve **Liste** arasında geçebilirsin; bir günün numarasına basınca o gün açılır.',
    'Bir videoya basınca durumu ve bağlantıları görünür.',
    'Boş yayın günlerini doldurmak için sohbete **Kanal planı** yaz.',
  ], [
    'Press **Calendar** in the top row. You can switch between **Month**, **Week**, **Day** and **List**; the number of a day opens that day.',
    'Press a video to see its state and its links.',
    'To fill the free publish days write **Channel plan** in the chat.',
  ]),
  topic('accounts', 'YouTube, Instagram ve TikTok bağlama', 'Connect YouTube, Instagram and TikTok', [
    'Sohbete **YouTube\'u bağla**, **Instagram\'ı bağla** ya da **TikTok\'u bağla** yaz ve kanalı söyle.',
    'Açılan sayfada kendi hesabınla giriş yap. Parolanı sohbete yazma.',
    'Bağlanınca **İstatistik** o kanalın sayılarını gösterir; yüklemeden önce yine senin onayın istenir.',
  ], [
    'Write **Connect YouTube**, **Connect Instagram** or **Connect TikTok** in the chat and name the channel.',
    'Sign in with your own account on the page that opens. Never write your password in the chat.',
    'Then **Statistics** shows the numbers of that channel; before an upload you are still asked for approval.',
  ]),
  topic('tools', 'Ses ve görsel araçlarını seçme', 'Choose the tools for voice and pictures', [
    'Sohbete **Ofis ayarları** yaz; seslendirme, görsel, klip ve müzik araçlarını seç.',
    'ai33 anahtarını **Ayarlar → Genel → ai33** bölümünden ekle ya da değiştir. Anahtarı sohbete yazma.',
    'Araç değişince yeni bir sohbet aç; açık sohbet eskisini kullanır.',
  ], [
    'Write **Office settings** in the chat and choose the tools for voice, pictures, clips and music.',
    'Add or change the ai33 key under **Settings → General → ai33**. Never write the key in the chat.',
    'Open a new chat after a change; an open one goes on with the old tool.',
  ]),
  topic('manage', 'Kanal değiştirme, kaldırma ve geri alma', 'Switch, remove and put back a channel', [
    'Sol üstteki kanal adına basınca bütün kanallar açılır; aramaya adını yazabilirsin.',
    'Kaldırmak için kanala sağ tıkla, **Kanalı kaldır**\'a bas. Dosyaları silinmez.',
    'Geri almak ya da tamamen silmek için **Ayarlar → Genel → Kaldırılan kanallar**\'a gel.',
  ], [
    'Press the name of the channel at the top left to see all channels; you can search by name.',
    'To remove one, right-click it and press **Remove channel**. Its files are kept.',
    'To put it back or delete it for good go to **Settings → General → Removed channels**.',
  ]),
  topic('rules', 'Ajanlara kural ve master prompt verme', 'Give the agents rules and a master prompt', [
    '**Ayarlar → Kurallar**\'da bütün ajanlara ya da tek bir ajana kendi kuralını yaz, **Kaydet**\'e bas.',
    'Kanal analizi ve yeni kanal için uzun bir yönergen varsa üst sıradaki **rulo simgesine** (Master prompt) bas ve dosyanı ekle.',
  ], [
    'Under **Settings → Rules** write your own rule for all agents or for one, and press **Save**.',
    'If you have long instructions for channel analysis and new channels, press the **scroll icon** (Master prompt) in the top row and add your file.',
  ]),
  topic('offices', 'Ofis ekleme ve ofisler arasında geçme', 'Add an office and switch between offices', [
    '**Ayarlar → Genel → Ofisler**\'de **Ofis klasörü ekle** ile var olanı ekle, **Yeni ofis kur** ile yenisini indir.',
    'Başka bir ofise geçmek için yanındaki **Göster**\'e bas.',
    'Yazılar küçükse aynı bölümdeki **+** ofis ekranını büyütür.',
  ], [
    'Under **Settings → General → Offices** add one you have with **Add office folder**, or download a new one with **Set up new office**.',
    'To switch to another office press **Show** beside it.',
    'If the text is small, **+** in the same part enlarges the office screen.',
  ]),
  topic('help', 'Güncelleme ve bir şey çalışmazsa', 'Updating, and when something does not work', [
    '**Ayarlar → Genel → Güncelle** hem ofisi hem uygulamayı yeniler. Render sürerken yapılmaz.',
    'Ekran takılırsa **Ofisler** bölümündeki **Yenile**\'ye ya da F5\'e bas.',
    'Ofis açılmıyorsa **Günlüğü aç** nedenini gösterir; içindekini sohbete yapıştırıp sorabilirsin.',
  ], [
    '**Settings → General → Update** renews both the office and the app. Not while a video is rendering.',
    'If the screen hangs, press **Reload** under **Offices**, or F5.',
    'If the office does not open, **Open the log** shows why; you can paste it into a chat and ask.',
  ]),
];
