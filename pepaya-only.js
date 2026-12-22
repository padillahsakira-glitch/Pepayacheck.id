/* PepayaCheck: hanya foto pepaya yang boleh dideteksi (model CLIP, jalan di browser).
   Muat file ini SETELAH script utama. */
(() => {
  const PEPAYA = [
    'a photo of a ripe yellow or orange papaya fruit',
    'a photo of an unripe green papaya fruit',
    'a photo of an overripe papaya fruit with brown spots'
  ];
  const LAIN = [
    'a photo of a mango', 'a photo of bananas', 'a photo of an orange',
    'a photo of a melon', 'a photo of a watermelon', 'a photo of a pineapple', 'a photo of an avocado',
    'a photo of a pumpkin or squash', 'a photo of an apple or pear',
    'a photo of leaves or a plant', 'a photo of a person',
    'a photo of an animal', 'a photo of an object, food, or room'
  ];
  const AMBANG = 0.5; // naikkan jika buah lain lolos, turunkan jika pepaya ditolak
  const PESAN_TOLAK = 'Tidak bisa dideteksi: foto ini bukan buah pepaya. Gunakan foto satu buah pepaya utuh dengan cahaya terang.';
  const PESAN_GAGAL = 'Pemeriksa pepaya belum bisa dimuat. Periksa koneksi internet, lalu coba lagi.';

  let modelPromise;
  function muatModel() {
    if (!modelPromise) {
      modelPromise = import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.5')
        .then(t => t.pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', { dtype: 'q8' }));
      modelPromise.catch(() => { modelPromise = null; });
    }
    return modelPromise;
  }

  async function adalahPepaya(url) {
    const model = await muatModel();
    const hasil = await model(url, [...PEPAYA, ...LAIN], { hypothesis_template: '{}' });
    const skor = hasil.filter(h => PEPAYA.includes(h.label)).reduce((n, h) => n + h.score, 0);
    return skor >= AMBANG;
  }

  function tampilTolak(judul, pesan) {
    lastStage = null;
    $('empty').classList.add('hidden');
    $('result').classList.remove('hidden');
    $('tag').style.background = 'var(--muted)';
    $('tag').textContent = 'Tidak diproses';
    $('title').textContent = judul;
    $('desc').textContent = pesan;
    $('bars').innerHTML = $('tips').innerHTML = '';
    $('pin').style.left = '0';
    $('askBtn').classList.add('hidden');
  }

  /* Tombol "Deteksi sekarang" */
  let lolos = false;
  const tombol = $('detectBtn');
  document.addEventListener('click', async e => {
    if (e.target !== tombol) return;
    if (lolos) { lolos = false; $('askBtn').classList.remove('hidden'); return; }
    e.stopPropagation();
    const foto = preview.src;
    tombol.disabled = true;
    tombol.textContent = 'Memeriksa…';
    try {
      const ok = await adalahPepaya(foto);
      if (preview.src !== foto) return; // foto sudah diganti
      tombol.disabled = false;
      if (ok) { lolos = true; tombol.click(); }
      else tampilTolak('Tidak bisa dideteksi', PESAN_TOLAK);
    } catch (err) {
      console.error(err);
      tampilTolak('Pemeriksaan gagal', PESAN_GAGAL);
    } finally {
      tombol.disabled = false;
      tombol.textContent = 'Deteksi sekarang';
    }
  }, true);

  /* Kirim foto lewat chat */
  const izin = new WeakSet();
  document.addEventListener('change', async e => {
    const input = e.target;
    if (input.id !== 'chatFile' || izin.has(e) || !input.files[0]) return;
    e.stopPropagation();
    const url = URL.createObjectURL(input.files[0]);
    botSay('Sedang memeriksa apakah ini pepaya…');
    try {
      if (await adalahPepaya(url)) {
        const lanjut = new Event('change', { bubbles: true });
        izin.add(lanjut);
        input.dispatchEvent(lanjut);
      } else {
        lastStage = null;
        botSay(PESAN_TOLAK);
        input.value = '';
      }
    } catch (err) {
      console.error(err);
      botSay(PESAN_GAGAL);
      input.value = '';
    } finally {
      URL.revokeObjectURL(url);
    }
  }, true);

  muatModel().catch(() => {}); // mulai unduh sejak halaman dibuka
})();
