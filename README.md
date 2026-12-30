# FrameCrew Desktop

Opens the [FrameCrew](https://github.com/celikkalper/framecrew) office in a window of its own, keeps it in the tray and tells you when an approval is waiting. The office itself stays in its own folder; using it in the browser keeps working.

[Türkçe](#türkçe)

## Install (Windows 10/11, 64 bit)

1. Download `FrameCrew-Desktop-Setup-x.y.z.exe` from [Releases](https://github.com/celikkalper/framecrew-desktop/releases) and open it. No administrator rights are needed.
2. The app is not signed, so Windows may warn about an unknown publisher: choose **More info**, then **Run anyway**.
3. Choose your FrameCrew folder, or let the app set up a new office. For a new one, Node.js 22 (or newer) and Git are needed; the app checks both and opens their download pages.

### Mac

1. Not every version has files for a Mac. Download the file for yours from the newest one that does in [Releases](https://github.com/celikkalper/framecrew-desktop/releases): `...-mac-arm64.dmg` for Apple chips (M1 and later), `...-mac-x64.dmg` for Intel. macOS 13 (Ventura) or newer is needed. The Apple menu → About This Mac says which one you have.
2. Open it and drag **FrameCrew Desktop** to **Applications**, then open it there. The Mac blocks it the first time, because the app has no Apple certificate: go to **System Settings → Privacy & Security**, scroll down and choose **Open Anyway**. This is needed once for each version you install by hand.
3. Go on as in step 3 above. The app then updates itself and the office, as on Windows. Where it cannot replace itself, for example because it is not in Applications, it opens the download page instead. The app's settings are in `~/Library/Application Support/framecrew-desktop`; delete that folder too when you remove the app.

![Drawing of the Windows warning: 1. More info, 2. Run anyway](docs/unknown-publisher.svg)

## Good to know

- An office that is already open is joined, never started twice.
- On Windows, – puts the window into the tray, next to the clock, and X closes the app after asking. On a Mac the red button only closes the window; quit with Cmd+Q.
- On quitting, the app asks about the office only while work is running. Without running work it closes offices it opened itself, and leaves one that was open before.
- **Chat** in the top row opens Claude Code or Antigravity next to the office, working in the office folder. The app runs the program installed on your computer; you sign in to it there with your own account, and the app never sees your password. A chat goes on while the panel is hidden, and ends when you quit the app, which asks first.
- The small chat button on a channel's card at the top opens a chat for that channel (from office 1.39 on). Any other new chat goes by the channel that is open on the office screen; its tab shows the name.
- Write in the box under the chat and press **Send**. Buttons above it write the office's commands for you (**New video**, **New short**, **Continue**; the rest under **All commands**) and add the channel that is open on the office screen: **New video (channel: Bread Lab)**; nothing starts before you press Send. **New chat** opens in a tab of its own and does not close the running one: one channel can be researched while another is in production. The tab shows the channel of the chat and whether it is your turn. When the tool asks something, answer with **↑ ↓ Choose Cancel**, or with the arrow keys and Enter while the box is empty. A message is never sent as an answer to a permission question.
- **Files** in the top row opens the folders of your finished videos and channels.
- **Chat**, **Files** (the folder) and **Settings** (the gear) are in the top row of the office. The list of offices, the size of the office screen and the log are under **Settings → Offices**, channels you took off the office under **Removed channels**, and short instructions under **How to use**. A red number on **Settings** means that new versions wait. The two versions, this app's and the office's, are in Settings; they are two programs, so the numbers differ. Language and light or dark theme are there too.
- **Settings → Appearance** has nine palettes, eighteen ready themes (each with its own font, corners and shadow, from [tweakcn](https://tweakcn.com)) and fifteen fonts. One choice changes this app and the office together (needs office 1.41.0).
- **Settings → Rules** shows what the agents follow: the general rules and those of each agent. The built-in rules can be read; your own rules are added below them, for every agent or for one. Yours win where the two contradict each other, stay when you update and go away with **Back to default**. Asking before publishing or spending, keeping passwords out of files and copyright cannot be switched off. An office of version 1.27.0 or newer is needed.
- **Settings → Automatic progress** (both off at first): **Start chats with automatic permission** opens Claude Code in its own auto mode, which asks only when it sees a risk; **Approve idea and script by itself** lets these two pass without a card (needs office 1.34.0). Production, credits, the finished video and uploads are still asked.
- Several office folders can be added in Settings. Approvals of every open one are announced.
- One **Update** button, at the top of Settings, does everything: first the office you see, with its agent files, then this app. It says what is new and asks before it starts. The app downloads its own new versions by itself and also installs them when you quit; the office is only updated when you ask. Neither happens while a video renders. If your own changes conflict with an office update, nothing is changed and the files are listed.
- Uninstalling the app removes its settings, caches and downloaded updates too. Your office folders, with your channels and videos, stay; delete them yourself if you no longer want them.

## Connecting your account

FrameCrew Desktop has no account of its own and no sign-in screen. You sign in inside Claude Code or Antigravity, with your own account, and use your own plan.

**Already signed in on this computer?** There is normally nothing to do: the panel runs the same program and it uses its saved sign-in.

**First time:**

1. Press **Chat** in the top row and choose **Claude Code** or **Antigravity**. If the tool is not installed, the app has a button for its installation page. Install it, then press **Check again**.
2. Press **New chat**. The tool opens in the panel and asks you to sign in.
   - **Claude Code** opens your browser. Sign in with your claude.ai account; a paid plan such as Pro or Max is needed. Claude Code also accepts a team account or a Claude Console account, which is billed by use.
   - **Antigravity** opens your browser. Choose **Continue with Google**, then your plan.
3. If the browser shows a code, paste it into the panel. If the browser does not open, click the link in the panel; in Claude Code you can also press `c` to copy it.
4. The tool may ask whether you trust the office folder. Agree only if it is your own office.

To change your Claude account, write `/login` in the chat; to sign out, write `/logout`.

**Your privacy:** you enter your password in the browser, not in this app. The app does not see it, and does not read or store your sign-in details. The tools keep those themselves.

## Development

`npm install`, then `npm start`. `npm test`, `npm run typecheck`, `npm run installer` (writes to `dist/`).

A pushed tag `vX.Y.Z` that equals the version in `package.json` builds the Windows installer on GitHub and puts it on a **draft** release, which is then published by hand. The Mac files are made on request only: **Actions → Mac → Run workflow** with the tag adds them to that release.

## Türkçe

[FrameCrew](https://github.com/celikkalper/framecrew) ofisini kendi penceresinde açar, saatin yanında açık kalır ve onay beklerken haber verir. Ofis kendi klasöründe kalır; tarayıcıdan kullanım aynen sürer.

**Kurulum (Windows 10/11, 64 bit)**

1. [Releases](https://github.com/celikkalper/framecrew-desktop/releases) sayfasından `FrameCrew-Desktop-Setup-x.y.z.exe` dosyasını indirip aç. Yönetici izni gerekmez.
2. Uygulama imzalı değildir, bu yüzden Windows "bilinmeyen yayıncı" uyarısı gösterebilir: **Ek bilgi**, sonra **Yine de çalıştır** (yukarıdaki çizim).
3. FrameCrew klasörünü seç ya da yeni ofis kurdur. Yeni ofis için Node.js 22 (ya da üstü) ve Git gerekir; uygulama ikisini de denetler ve indirme sayfalarını açar.

**Mac'te kurulum**

1. [Releases](https://github.com/celikkalper/framecrew-desktop/releases) sayfasında Mac dosyası olan en yeni sürümden (her sürümde olmaz) Mac'ine uyan dosyayı indir: Apple çipli (M1 ve sonrası) için `...-mac-arm64.dmg`, Intel için `...-mac-x64.dmg`. macOS 13 (Ventura) ya da üstü gerekir. Hangisi olduğu Apple menüsü → Bu Mac Hakkında'da yazar.
2. Dosyayı aç, **FrameCrew Desktop**'ı **Uygulamalar**'a sürükle ve oradan aç. Uygulamanın Apple sertifikası olmadığı için Mac ilk açılışta engeller: **Sistem Ayarları → Gizlilik ve Güvenlik** sayfasında aşağı in, **Yine de Aç**'a bas. Elle kurduğun her sürümde bir kez gerekir.
3. Yukarıdaki 3. adımla sürdür. Uygulama bundan sonra Windows'taki gibi kendini de ofisi de günceller. Kendini değiştiremediği yerde, örneğin Uygulamalar klasöründe değilse, indirme sayfasını açar. Ayarları `~/Library/Application Support/framecrew-desktop` klasöründedir; uygulamayı kaldırınca o klasörü de sil.

**Bilmen gerekenler**

- Windows'ta – tuşu pencereyi saatin yanına indirir, X tuşu sorup uygulamayı kapatır. Mac'te kırmızı düğme yalnızca pencereyi kapatır; çıkmak için Cmd+Q.
- Çıkarken yalnızca süren iş varsa ofis için soru sorar. İş yoksa kendi açtığı ofisleri kapatır, önceden açık olana dokunmaz.
- Üst satırdaki **Sohbet**, ofisin yanında Claude Code ya da Antigravity açar; araç ofis klasöründe çalışır. Uygulama bilgisayarında kurulu programı çalıştırır; girişi o programın içinde kendi hesabınla yaparsın, uygulama parolanı görmez. Panel gizliyken sohbet sürer. Uygulamadan çıkınca sohbet biter, çıkmadan önce sorulur.
- Üstteki kanal kartındaki küçük sohbet düğmesi o kanal için sohbet açar (ofis 1.39'dan başlayarak). Başka yoldan açılan yeni sohbet, ofis ekranında açık olan kanalın adını alır; ad sekmesinde yazar.
- Sohbetin altındaki kutuya yazıp **Gönder**'e bas. Kutunun üstündeki düğmeler ofisin komutlarını senin yerine yazar (**Yeni video**, **Yeni kısa video**, **Devam et**; gerisi **Tüm komutlar** içinde) ve ofis ekranında açık olan kanalı ekler: **Yeni video (kanal: Bread Lab)**; Gönder'e basmadan hiçbir iş başlamaz. **Yeni sohbet** ayrı bir sekmede açılır ve süren sohbeti kapatmaz: bir kanalda üretim sürerken başka bir kanalı araştırtabilirsin. Sekme, sohbetin kanalını ve seni bekleyip beklemediğini gösterir. Araç bir şey sorunca **↑ ↓ Seç Vazgeç** düğmeleriyle, ya da kutu boşken ok tuşları ve Enter ile yanıtla. Mesajın hiçbir zaman izin sorusuna yanıt olarak gönderilmez.
- Üst satırdaki **Dosyalar**, biten videolarının ve kanallarının klasörlerini açar.
- **Sohbet**, **Dosyalar** (klasör) ve **Ayarlar** (dişli) ofisin üst satırındadır. Ofislerin listesi, ofis ekranının boyu ve günlük **Ayarlar → Ofisler**'de, ofisten çıkardığın kanallar **Kaldırılan kanallar**'da, kısa anlatımlar **Nasıl kullanılır**'dadır. **Ayarlar**'ın köşesindeki kırmızı rakam yeni sürüm olduğunu gösterir. Uygulamanın ve ofisin sürümü Ayarlar'da yazar; ikisi ayrı program olduğu için numaraları farklıdır. Dil ile açık ya da koyu tema da oradadır.
- **Ayarlar → Görünüm**'de dokuz palet, on sekiz hazır tema (her biri kendi yazı tipi, köşesi ve gölgesiyle, [tweakcn](https://tweakcn.com)'den) ve on beş yazı tipi vardır. Tek seçim bu uygulamayı ve ofisi birlikte değiştirir (ofis 1.41.0 gerekir).
- **Ayarlar → Kurallar** ajanların neye uyduğunu gösterir: genel kurallar ve her ajanın kendi kuralları. Hazır kurallar yalnızca okunur; altına bütün ajanlar için ya da tek bir ajan için kendi kurallarını yazarsın. Çelişirse seninki geçerli olur, güncellemede korunur, **Varsayılana dön** ile silinir. Yayından ve harcamadan önce onay istemek, parolaları dosyaya yazmamak ve telif kuralı kapatılamaz. Ofisin 1.27.0 ya da daha yeni olması gerekir.
- **Ayarlar → Otomatik ilerleme** (ikisi de başta kapalıdır): **Sohbeti otomatik izinle başlat**, Claude Code'u yalnızca riskli gördüğünde soran kendi otomatik kipinde açar; **Fikir ve senaryoyu kendiliğinden onayla**, bu ikisini kart beklemeden geçirir (ofis 1.34.0 gerekir). Üretim, kredi, bitmiş video ve yükleme yine sorulur.
- Ayarlar'dan birden fazla ofis klasörü eklenebilir. Açık olan hepsinin onayları bildirilir.
- Ayarlar'ın en üstündeki tek **Güncelle** düğmesi her şeyi yapar: önce gördüğün ofisi ajan dosyalarıyla birlikte, sonra bu uygulamayı günceller. Neyin yeni olduğunu söyler ve başlamadan sorar. Uygulama kendi yeni sürümünü kendisi indirir, basmazsan uygulamadan çıkınca kurulur; ofis yalnızca sen isteyince güncellenir. Render sürerken ikisi de yapılmaz. Kendi değişikliklerin ofis güncellemesiyle çakışırsa hiçbir şey değiştirilmez, dosyalar listelenir.
- Uygulamayı kaldırınca ayarları, önbelleği ve indirdiği güncellemeler de silinir. Kanallarının ve videolarının olduğu ofis klasörleri kalır; istemiyorsan onları kendin sil.

**Hesabını bağlama**

FrameCrew Desktop'ın kendi hesabı ya da giriş ekranı yoktur. Girişi Claude Code'un ya da Antigravity'nin içinde kendi hesabınla yapar, kendi planını kullanırsın.

**Bu bilgisayarda zaten giriş yaptıysan** normalde bir şey yapman gerekmez: panel aynı programı çalıştırır, o da kayıtlı girişini kullanır.

**İlk kez kullanıyorsan:**

1. Üst satırdaki **Sohbet** düğmesine bas, **Claude Code** ya da **Antigravity**'yi seç. Araç kurulu değilse uygulamada kurulum sayfasını açan bir düğme çıkar. Kurduktan sonra **Yeniden denetle**'ye bas.
2. **Yeni sohbet**'e bas. Araç panelde açılır ve giriş ister.
   - **Claude Code** tarayıcını açar. claude.ai hesabınla gir; Pro ya da Max gibi ücretli bir plan gerekir. Claude Code ekip hesabını ve kullandıkça ödenen Claude Console hesabını da kabul eder.
   - **Antigravity** tarayıcını açar. **Google ile devam et**'i, sonra planını seç.
3. Tarayıcı bir kod gösterirse onu panele yapıştır. Tarayıcı açılmazsa paneldeki bağlantıya tıkla; Claude Code'da `c` tuşuyla bağlantıyı kopyalayabilirsin.
4. Araç, ofis klasörüne güvenip güvenmediğini sorabilir. Yalnızca kendi ofisinse onayla.

Claude hesabını değiştirmek için sohbete `/login`, çıkış yapmak için `/logout` yaz.

**Gizliliğin:** Parolanı bu uygulamaya değil, tarayıcıya girersin. Uygulama parolanı görmez, giriş bilgilerini okumaz ve saklamaz. Onları araçların kendisi tutar.

## License

MIT
