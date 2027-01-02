import type { Lang } from './strings';

/** How things are done, for Settings → How to use. `**…**` is the name of a button or the text to write in the chat. */
export interface GuideTopic { id: string; title: Record<Lang, string>; steps: Record<Lang, string[]> }
const topic = (id: string, tr: string, en: string, trSteps: string[], enSteps: string[]): GuideTopic => ({ id, title: { tr, en }, steps: { tr: trSteps, en: enSteps } });

export const guide: GuideTopic[] = [
  topic('chat', 'Sohbet açma ve ajanlarla konuşma', 'Open a chat and talk to the agents', [
    'Üst sıradaki **Sohbet** düğmesine bas, **Claude Code** ya da **Antigravity**\'yi seç.',
    '**Yeni sohbet**\'e bas. İlk seferde araç giriş ister; tarayıcıda kendi hesabınla onayla.',
    'Alttaki kutuya ne istediğini yaz, **Gönder**\'e bas. Hazır işler **Tüm komutlar** listesindedir.',
    'Sohbet, ofis ekranında açık olan kanalla başlar. Hiçbir kanala bağlı olmasın istersen önce sol üstten **Kanal seçilmedi**\'yi seç.',
    'Araç bir şey sorarsa **↑ ↓** ile seçeneğe gel, **Seç**\'e bas.',
  ], [
    'Press **Chat** in the top row and choose **Claude Code** or **Antigravity**.',
    'Press **New chat**. The first time the tool asks you to sign in; confirm in the browser with your own account.',
    'Write what you want in the box below and press **Send**. Ready-made jobs are under **All commands**.',
    'A chat begins with the channel that is open on the office screen. To keep it free of any channel, first choose **No channel selected** at the top left.',
    'When the tool asks something, go to the option with **↑ ↓** and press **Choose**.',
  ]),
  topic('channel', 'Kanal kurma ya da var olanı ekleme', 'Set up a channel or add one you have', [
    'Yeni kanal için sohbete **Yeni kanal kur** yaz: niş, isim, marka ve ilk fikirler sırayla gelir.',
    'En kısa yol sağ tık: **Kanal seçilmedi**\'ye sağ tıklayınca yeni kanal, Instagram ya da TikTok kurulur; bir kanala sağ tıklayınca o kanalda eksik olan yerler çıkar. Komut kutuya yazılır, **Gönder**\'e sen basarsın.',
    'YouTube\'da kanalın varsa **Mevcut kanalı bağla** yaz ve bağlantısını ver.',
    'Yalnızca Instagram için **Instagram\'ı kur**, TikTok için **TikTok\'u kur** yaz. Önce nişe bakmak için **Instagram niş araştırması** ya da **TikTok niş araştırması**.',
  ], [
    'For a new channel write **New channel** in the chat: niche, name, brand and the first ideas come one after another.',
    'The shortest way is a right click: on **No channel selected** for a new channel, Instagram or TikTok; on a channel for the places it does not have yet. The command is put into the box, you press **Send**.',
    'If you have a channel on YouTube, write **Connect existing channel** and give its link.',
    'For Instagram alone write **Set up Instagram**, for TikTok **Set up TikTok**. To look at the niche first: **Instagram niche research** or **TikTok niche research**.',
  ]),
  topic('video', 'Video yapma', 'Make a video', [
    'Ofis ekranında kanalı seç, sohbete **Yeni video** yaz.',
    'Fikri onayla. Senaryo kartında üç açılıştan birini seçip senaryoyu onayla, sonra üretimi onayla. Kredi harcayan işler üretim onayından sonra başlar.',
    'Seslendirme senaryoyla karşılaştırılır; eksik ya da tekrar eden cümle bulunursa sana söylenir. Tablo, grafik ve sayılar söylendikleri anda ekrana gelir.',
    'Taslağı sesiyle izle; beğenmediğin yeri yaz, düzeltilsin. Beğenince **Son render boyutu** ve **Render hızı** seçip onayla: **sakin** hızda bilgisayarı kullanmaya devam edebilirsin.',
    'Kısa video için **Yeni kısa video:** yazıp konuyu ekle. Bitmiş bir videodan kısa çıkarmak için **Videodan kısalar** yaz.',
    'Yarım kalan işi **Devam et** sürdürür.',
  ], [
    'Choose the channel on the office screen and write **New video** in the chat.',
    'Approve the idea. On the script card choose one of three openings and approve the script, then the production. Work that costs credits starts after the production approval.',
    'The narration is compared with the script, and you are told of sentences left out or said twice. Tables, charts and numbers come on the screen when they are said.',
    'Watch the draft with its sound; write what you do not like and it is changed. When you like it, choose **Size of the final render** and **Render speed** and approve: with the **calm** speed you can go on using the computer.',
    'For a short video write **New short:** and add the topic. To cut Shorts from a finished video write **Shorts from video**.',
    '**Continue** goes on with a job that stopped.',
  ]),
  topic('social', 'Instagram ve TikTok\'u kullanma', 'Use Instagram and TikTok', [
    'Hem YouTube\'u hem sosyal medyası olan kanalda iki sekme çıkar: **YouTube** ve **Sosyal medya**. Her biri yalnızca kendi işlerini gösterir.',
    'Ofisi yalnızca sosyal medya için de kullanabilirsin: yeni ofis bunu ilk açılışta sorar, sonra **Kanal seçilmedi** ekranındaki **Değiştir** ile değişir.',
    'Yeni gönderi için **Yeni gönderi:** ya da **Yeni TikTok gönderisi:** yazıp konuyu ekle. Bitmiş videodan çıkarmak için **Videodan Instagram** ya da **Videodan TikTok** yaz.',
    'Fikir ararken **Instagram trendleri** ya da **TikTok trendleri** yaz; nişinde şu an öne çıkanlara bakar.',
    'Hesabın bağlıysa onayladığın Instagram gönderisini ofis saatinde paylaşır; bilgisayar ve ofis açık olmalı.',
    'TikTok videosu onayından sonra telefonundaki TikTok gelen kutuna taslak olarak gider. Oradan açar, açıklamayı yapıştırır ve sen paylaşırsın.',
  ], [
    'A channel with both YouTube and social media has two tabs: **YouTube** and **Social media**. Each shows only its own jobs.',
    'You can use the office for social media alone: a new office asks at the first start, and later **Change** on the **No channel selected** screen changes it.',
    'For a new post write **New post:** or **New TikTok post:** and add the topic. To make them from a finished video write **Instagram from video** or **TikTok from video**.',
    'For ideas write **Instagram trends** or **TikTok trends**; it looks at what stands out in your niche now.',
    'With a connected account the office posts an approved Instagram post at its time; the computer and the office must be on.',
    'After your approval a TikTok video goes to the TikTok inbox on your phone as a draft. Open it there, paste the caption and post it yourself.',
  ]),
  topic('photos', 'Kapakta kendi fotoğrafını kullanma', 'Use your own photo on the cover', [
    'Üst sıradaki **klasör simgesi** ile kanalın klasörünü aç.',
    'Kendi fotoğraflarını **photos/me**, ürününkileri **photos/products/ürün-adı** klasörüne koy. Net, iyi ışıklı ve birkaç farklı ifadeyle olsun.',
    'Kapak bunlarla hazırlanır: ışık ve arka plan uydurulur, yüz ve ürün değişmez. Başkasının fotoğrafını yalnızca izni varsa koy.',
  ], [
    'Open the folder of the channel with the **folder icon** in the top row.',
    'Put photos of yourself into **photos/me** and of a product into **photos/products/product-name**. Sharp, in good light, with a few expressions.',
    'The cover is made with them: light and background are fitted, face and product stay as they are. Use a photo of somebody else only with their consent.',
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
    'Bir videoya basınca durumu ve bağlantıları görünür. Yayına giren video hâlâ eski durumda duruyorsa **YouTube\'dan yenile**\'ye bas ya da videoyu açıp yayında olarak işaretle.',
    'Günü geçmiş bir fikri silmek için üstüne, sonra **Fikri sil**\'e bas.',
    'Boş yayın günlerini doldurmak için sohbete **Kanal planı** yaz.',
    '**Takvim** ve **İstatistik** düğmelerine ikinci kez basınca önceki ekrana dönersin.',
  ], [
    'Press **Calendar** in the top row. You can switch between **Month**, **Week**, **Day** and **List**; the number of a day opens that day.',
    'Press a video to see its state and its links. If one that is public still shows its old state, press **Refresh from YouTube**, or open it and mark it as public.',
    'To delete an idea whose day has passed, press it and then **Delete idea**.',
    'To fill the free publish days write **Channel plan** in the chat.',
    'A second press on **Calendar** or **Statistics** takes you back to what was open before.',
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
    'Kanalı başka bilgisayara taşımak için iki ofisi de kapat ve kanalın klasörünü oradaki **workspace/channels** içine kopyala; işleri, istatistikleri ve takvimi birlikte gelir. YouTube, Instagram ve TikTok girişini orada yeniden yaparsın.',
  ], [
    'Press the name of the channel at the top left to see all channels; you can search by name.',
    'To remove one, right-click it and press **Remove channel**. Its files are kept.',
    'To put it back or delete it for good go to **Settings → General → Removed channels**.',
    'To move a channel to another computer, close both offices and copy its folder into **workspace/channels** there; its jobs, statistics and calendar come along. Sign in to YouTube, Instagram and TikTok again on that computer.',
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
  topic('look', 'Tema ve yazı tipi seçme', 'Choose a theme and font', [
    '**Ayarlar → Genel → Görünüm**\'de **Açık**, **Koyu** ya da **Saate göre**\'yi seç.',
    'Aynı yerdeki **Hazır temalar**\'dan birine bas; renkler ve yazı tipi ofiste ve uygulamada birlikte değişir.',
  ], [
    'Under **Settings → General → Appearance** choose **Light**, **Dark** or **By the clock**.',
    'Press one of the **Ready themes** in the same place; colours and font change in the office and the app together.',
  ]),
  topic('vault', 'Obsidian\'a yedekleme', 'Back up to Obsidian', [
    '**Ayarlar → Genel → Obsidian**\'da **Kasa seç**\'e bas ve kasanın klasörünü göster.',
    'Kanal notların, takvimin, istatistiklerin ve kendi kuralların ofis açıkken iki dakikada bir eşitlenir.',
    'Videolar ve resimler kasaya girmez; onları yedeklemek için **workspace** klasörünü kopyala.',
  ], [
    'Under **Settings → General → Obsidian** press **Choose vault** and show the folder of your vault.',
    'Your channel notes, calendar, statistics and own rules are kept in step every two minutes while the office is open.',
    'Videos and pictures do not go into the vault; to back them up copy the folder **workspace**.',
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
