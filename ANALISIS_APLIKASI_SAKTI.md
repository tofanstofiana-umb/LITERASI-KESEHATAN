# Analisis aplikasi SAKTI

Tanggal: 6 September 2026. Lingkup: berkas aplikasi pada `E:\LITERASI KESEHATAN`.

## Kesimpulan

SAKTI merupakan aplikasi web statis edukasi kesehatan dengan katalog 21 modul, materi multimodal, refleksi, rencana aksi, dan ringkasan jawaban. Fondasi produk cukup lengkap untuk prototipe pembelajaran. Akan tetapi, penghapusan jawaban dan indikator progres perlu diperbaiki sebelum keduanya dapat diandalkan pengguna. Belum ada dasar dari pemeriksaan ini untuk menyatakan aplikasi siap produksi atau isi medisnya tervalidasi.

Audit ini tidak mengubah kode aplikasi. Pemeriksaan mencakup inventaris, pembacaan kode, pemeriksaan referensi berkas statis, kompilasi sintaks JavaScript, serta simulasi terbatas fungsi penyimpanan dan progres menggunakan Node.js. Tidak dilakukan pengujian visual browser, pengiriman formulir, pemeriksaan server produksi, atau validasi klinis dan bibliografi. Dokumen Word/PDF pendukung hanya diinventarisasi, tidak ditelaah isinya.

## Struktur dan cakupan

- 23 halaman HTML: beranda, 21 modul, dan halaman terima kasih.
- Modul: TBC, jantung, kanker, kusta, HIV, sifilis, bullying/depresi remaja, ginjal, diabetes, hipertensi, ISPA, GERD, kutil, bisul, sariawan, karies gigi, maloklusi, nekrosis gigi, obesitas, tifoid (`typus.html`), dan diare.
- `index.html` mengelola katalog, pencarian, filter jenis teks, panel halaman, formulir umpan balik, serta pengiriman analitik.
- HTML modul memuat CSS dan JavaScript masing-masing. `sakti_assets/premium.js` dan `premium.css` menambahkan navigasi bersama, pengaturan huruf, mode mudah dibaca, dialog panduan, ringkasan otomatis, penyimpanan tambahan, serta dashboard progres.
- Jawaban disimpan dalam localStorage per browser/origin. Tidak ditemukan backend aplikasi, akun pengguna, sinkronisasi lintas perangkat, manifest PWA, atau service worker pada berkas aplikasi yang diperiksa.
- Formulir menggunakan atribut Netlify; server penerima tidak termasuk dalam folder ini.

Arsitektur ini sederhana untuk distribusi statis, tetapi logika modul dan lapisan bersama memiliki tanggung jawab yang tumpang tindih. Banyak perubahan perlu diterapkan berulang pada HTML yang berbeda.

## Temuan prioritas

### 1. Tinggi — Reset tidak menghapus semua salinan jawaban

Lokasi: `bisul.html:60`, `kutil.html:60`, `sariawan.html:60`, `tbc.html:1239`; mekanisme tambahan di `sakti_assets/premium.js`, fungsi `persistControls`, `restoreControls`, dan `enhanceSaving`.

Modul menyimpan jawaban dengan prefiksnya sendiri, misalnya `saktiBisulInfo_`. Lapisan bersama juga menyimpan nilai kontrol memakai `saktiFallback.v1.<halaman>...`. Reset modul menghapus prefiks modul, lalu memuat ulang halaman; salinan fallback tetap ada dan dapat mengisi kembali kontrol yang kosong.

Simulasi dengan fungsi asli membuktikan teks “Catatan uji” kembali setelah prefiks modul dihapus dan fungsi pemulihan dijalankan. Ini merupakan pengujian fungsi dengan DOM tiruan, bukan klik langsung pada browser.

Dampak: harapan pengguna bahwa jawaban telah dihapus tidak terpenuhi. Jawaban yang tampil juga berpotensi berbeda dari sumber yang dibaca pembuat ringkasan, sebab pemulihan fallback tidak mengirim event input/change.

Perbaikan: satukan sumber penyimpanan, sediakan reset per modul yang mencakup seluruh namespace terkait, dan uji isi → reset → muat ulang → ringkasan kosong. Jangan menghapus seluruh localStorage origin tanpa pembatasan.

### 2. Tinggi — Dashboard belum mengukur penyelesaian belajar

Lokasi: `sakti_assets/premium.js:439` dan `:470`.

Dashboard membaca properti `progress` dan `completed`, tetapi penulis progres yang ditemukan hanya `markOpened()`, yang menetapkan minimal 5%. Tidak ditemukan penghubung dari tahapan modul ke penyimpanan progres bersama atau penetapan selesai. Simulasi membuka modul dua kali menghasilkan progres tetap 5%.

Dampak: label “Selesai” dan “Rata-rata progres” terlihat seperti pengukuran belajar, tetapi alur bawaan belum menyediakan pengukurannya. Ini terutama penting bila dashboard akan digunakan untuk penelitian atau evaluasi pembelajaran.

Perbaikan: tetapkan definisi progres yang eksplisit, hubungkan dengan tahap yang dikunjungi/diselesaikan, dan sediakan tindakan selesai yang jelas. Bedakan telah membuka, telah membaca, dan menguasai materi.

### 3. Sedang — Ketahanan penyimpanan tidak konsisten

Lokasi contoh: `bisul.html:54`, `kutil.html:54`, `sariawan.html:54`, `sifilis.html:1204`, `maloklusi-gigi.html:576`.

Sejumlah modul mengakses localStorage langsung tanpa penanganan kegagalan, sementara modul lain dan lapisan bersama memakai try/catch. Ada pula JSON.parse pada data tersimpan tanpa penanganan data rusak. Kegagalan akses atau JSON tidak valid dapat menghentikan sisa inisialisasi terkait.

Perbaikan: gunakan adaptor penyimpanan bersama, validasi bentuk data, dan tampilkan status apabila penyimpanan gagal. Uji akses ditolak, kuota penuh, serta data tersimpan tidak valid.

### 4. Sedang — Penyimpanan tambahan terlalu luas dan rapuh terhadap perubahan halaman

`persistControls()` menelusuri seluruh textarea, input yang tidak dikecualikan, dan select pada setiap event input/change. Identitas penyimpanan mengandung indeks kontrol dalam halaman. Penyisipan atau pengurutan ulang kontrol dapat mengubah kunci pemulihan.

Perbaikan: simpan kontrol yang berubah saja, gunakan identitas stabil, dan tandai secara eksplisit kontrol yang boleh dipersistenkan. Hindari dua salinan untuk nilai yang sama.

### 5. Sedang — Formulir dan analitik memerlukan verifikasi deployment

Lokasi: `index.html:2520`, `:2587`, dan `:2667`.

Formulir umpan balik mengandalkan pemrosesan formulir Netlify. Analitik mengirim POST ke `/`, berisi event, panel halaman, nama modul, lebar perangkat, dan waktu. Pengiriman analitik berjalan otomatis pada protokol HTTP dan kegagalannya diabaikan; status HTTP respons juga tidak diperiksa.

Ini belum membuktikan formulir gagal di produksi. Namun, berkas HTML saja tidak membuktikan pesan diterima. Hosting yang tidak memproses formulir tersebut memerlukan endpoint tersendiri. POST ke akar juga perlu ditinjau bila aplikasi ditempatkan pada subdirektori.

Perbaikan: uji satu kiriman pada hosting tujuan sampai terlihat di penyimpanan penerima, pastikan status gagal ditangani, dan dokumentasikan alur data. Petunjuk “jawaban tersimpan di browser” perlu dibedakan dari umpan balik dan analitik yang dikirim ke server.

### 6. Sedang — Dialog aksesibilitas belum lengkap

Lokasi: `sakti_assets/premium.js`, fungsi `createGuideDialog`, `openGuide`, `createCoreSummaryDialog`, dan `openCoreSummary`.

Dialog memiliki role, aria-modal, label, fokus awal, dan tombol Escape. Akan tetapi, tidak terlihat penguncian fokus di dalam dialog, penonaktifan interaksi latar, atau pemulihan fokus ke tombol pemicu setelah ditutup.

Empat dari lima elemen video tidak memiliki track caption: diabetes, GERD, ginjal, dan ISPA. Hipertensi sudah memiliki VTT. Ketiadaan track tidak membuktikan tidak ada teks tertanam/transkrip; isi video belum diperiksa.

Perbaikan: lengkapi siklus fokus modal, verifikasi keyboard dan pembaca layar, serta tinjau kebutuhan caption/transkrip tiap video.

### 7. Sedang — Ringkasan “Inti Materi” belum melalui seleksi editorial

Lokasi: `sakti_assets/premium.js`, fungsi `openCoreSummary`.

Ringkasan mengambil teks berdasarkan selector, panjang 28–280 karakter, dan urutan DOM, lalu memilih maksimal 18 cuplikan. Mekanisme ini bukan peringkasan semantik; kalimat instruksi atau refleksi dapat terpilih sementara pesan kesehatan penting di bagian akhir tidak masuk.

Perbaikan: sediakan ringkasan yang ditulis dan ditinjau untuk masing-masing modul, atau gunakan penanda eksplisit bagi poin terpilih. Penilaian kelengkapan pesan medis memerlukan penelaah bidang terkait.

### 8. Sedang — Paket distribusi besar dan bercampur berkas kerja

Inventaris seluruh folder sekitar 409 MiB. Dua folder sementara `.codex_tmp_haki` dan `.codex_tmp_manual` berjumlah sekitar 131,79 MiB. Dokumen HaKI menambah sekitar 6,07 MiB. Setelah mengeluarkan tiga kelompok tersebut, paket lainnya masih sekitar 271 MiB.

Lima MP4 berjumlah 99,17 MiB. Video ginjal sekitar 49,77 MiB dan GERD 25,05 MiB. Video memakai `preload="metadata"`, sehingga ukuran total ini bukan ukuran unduhan awal halaman.

Perbaikan: bentuk folder keluaran publikasi dengan daftar berkas yang disengaja, optimalkan gambar dan video, lalu ukur transfer aktual dan waktu muat pada jaringan seluler. Jangan menghapus berkas kerja atau aset hanya berdasarkan nama; periksa referensi dinamis terlebih dahulu.

### 9. Sedang — Pemeliharaan CSS dan modul akan semakin sulit

Halaman mencampurkan konten, gaya, dan perilaku dalam berkas besar; beberapa modul juga sangat padat dalam sedikit baris. Ditemukan 102 deklarasi `!important` pada index dan 108 pada CSS bersama. Ini bukan kesalahan otomatis, tetapi menunjukkan risiko konflik override ketika tampilan modul diubah.

Perbaikan: ekstrak komponen navigasi, penyimpanan, dialog, ringkasan, serta token desain secara bertahap. Pertahankan format HTML statis bila sesuai kebutuhan; migrasi framework tidak wajib.

## Keamanan dan privasi

Hal positif: `_headers` mendeklarasikan nosniff, kebijakan referrer, pembatasan kamera/mikrofon/geolokasi, dan SAMEORIGIN. Lapisan bersama menggunakan escaping pada ringkasan cuplikan, sedangkan ringkasan jawaban contoh memakai textContent. Pemakaian innerHTML sendiri tidak cukup untuk menyimpulkan adanya XSS.

Header tersebut merupakan konfigurasi yang harus dibuktikan aktif pada hosting. Tidak ada Content-Security-Policy pada berkas itu. Penerapannya perlu dirancang sesuai skrip dan gaya inline agar tidak mematikan aplikasi.

Jawaban localStorage tidak memiliki kontrol akun dalam aplikasi dan tidak dibersihkan otomatis berdasarkan sesi. Peringatan perangkat bersama sudah ada pada panduan, tetapi efektivitas reset harus dipulihkan. Tambahkan penjelasan praktis tentang tempat penyimpanan, cara menghapus, dan perbedaan data lokal versus data yang dikirim.

Audit ini bukan penetration test dan tidak membuktikan aplikasi bebas kerentanan.

## Kualitas pedagogis dan konten

Kekuatan yang terlihat: variasi drama, cerpen, teks informatif, infografis dan video; keterlibatan aktif melalui refleksi; rencana aksi; serta ekspor/cetak pada sejumlah modul. Kombinasi tersebut mendukung pembelajaran yang lebih luas daripada sekadar membaca informasi.

Keterbatasan: refleksi pribadi dan progres membuka halaman belum membuktikan peningkatan pengetahuan atau perubahan perilaku. Jika digunakan untuk penelitian, definisikan indikator terukur, instrumen evaluasi, dan batas interpretasi hasil.

Beberapa teks produk masih memuat penjelasan proses penyusunan. Contohnya beranda Bisul menerangkan bahwa topiknya bukan infografis sehingga tidak memuat poster, tokoh, atau adegan. Penjelasan tersebut dapat diganti petunjuk positif tentang apa yang dapat dilakukan pengguna.

Daftar referensi tersedia pada sejumlah modul. Pemeriksaan ini tidak memverifikasi keabsahan semua DOI, kemutakhiran rekomendasi, ketepatan dosis, tanda bahaya, maupun hak penggunaan aset. Buat register per modul berisi penulis, penelaah medis, tanggal tinjau, sumber, lisensi aset, dan jadwal pembaruan. Jangan menyatakan validasi klinis hanya berdasarkan keberadaan referensi.

## Pemeriksaan yang selesai

| Pemeriksaan | Hasil dan batas |
|---|---|
| Inventaris HTML dan katalog | 23 HTML, 21 tautan modul |
| Kompilasi skrip inline seluruh HTML | Tidak ditemukan kesalahan sintaks oleh Node.js |
| Kompilasi premium.js | Lulus |
| ID HTML yang ditulis statis | Tidak ditemukan duplikasi pada pemindaian atribut |
| Referensi src/href/poster lokal statis | Tidak ditemukan berkas hilang; ekspresi template JavaScript dikecualikan |
| Atribut alt gambar | Pemindaian tidak menemukan tag img tanpa alt; kualitas deskripsi belum dinilai |
| Simulasi reset penyimpanan | Salinan fallback memulihkan jawaban setelah reset prefiks modul |
| Simulasi pembukaan modul | Progres tetap 5% setelah dua kali pemanggilan |
| Pengujian visual, seluruh interaksi, cetak dan video | Belum dilakukan |
| Formulir produksi, header HTTP aktual, validasi medis | Belum dilakukan |

Pemindaian HTML memakai pencocokan atribut/sintaks, bukan validator HTML penuh. Tidak ada kesalahan sintaks bukan berarti seluruh perilaku runtime benar.

## Urutan perbaikan dan kriteria penerimaan

1. Satukan penyimpanan dan reset. Jawaban tidak kembali setelah reset dan reload; ringkasan juga kosong.
2. Hubungkan progres dengan tahapan nyata. Pengguna dapat mencapai selesai melalui alur resmi; dashboard sesuai keadaan modul.
3. Tangani storage gagal/rusak. Materi dan navigasi tetap dapat digunakan walau jawaban tidak dapat disimpan.
4. Verifikasi deployment formulir dan analitik. Satu kiriman uji terkonfirmasi diterima; kegagalan tidak menampilkan keberhasilan palsu.
5. Uji modal, keyboard, ukuran huruf, mode mudah, caption, tampilan ponsel, dan hasil cetak.
6. Pisahkan paket publikasi, optimalkan aset, dan ukur performa nyata.
7. Lakukan penelaahan editorial/medis dan catat versi sumber serta lisensi aset.

Prioritas pertama adalah keandalan janji aplikasi kepada pengguna: jawaban benar-benar terhapus ketika diminta, dan progres menggambarkan aktivitas yang benar-benar diukur.
