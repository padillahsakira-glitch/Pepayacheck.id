/* Menyimpan hasil deteksi ke Supabase. Muat SETELAH script utama. */
(() => {
  const URL_PROYEK = 'https://ujukeqsfgwgfvanfpuvb.supabase.co';   // contoh: https://abcd.supabase.co
  const KUNCI = 'sb_publishable_cXcsklSAEPTlxIXte7xmKA_KJkzIrUl';    // JANGAN pakai secret / service_role key

  async function simpan(tahap, sumber) {
    try {
      const r = await fetch(URL_PROYEK + '/rest/v1/deteksi', {
        method: 'POST',
        headers: { apikey: KUNCI, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
        body: JSON.stringify({ tahap, sumber })
      });
      if (!r.ok) console.error('Gagal menyimpan:', r.status, await r.text());
    } catch (e) {
      console.error('Gagal menyimpan:', e);
    }
  }

  const asli = botSay;
  botSay = function (teks, extra, chips) {
    asli(teks, extra, chips);
    if (extra && extra.badge) simpan(lastStage, 'chat');
    else if (teks.startsWith('Hasil deteksi terbaru')) simpan(lastStage, 'panel');
  };
})();
