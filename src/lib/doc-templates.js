export const docTemplates = {
  blank: { name: "Halaman kosong", sections: [] },
  api: { name: "Dokumentasi API", sections: ["Ringkasan", "Autentikasi", "Request", "Response", "Kode kesalahan"] },
  architecture: { name: "Arsitektur sistem", sections: ["Ringkasan", "Komponen", "Alur data", "Dependensi"] },
  sop: { name: "SOP", sections: ["Tujuan", "Prasyarat", "Langkah-langkah", "Verifikasi"] },
}

export function templateBlocks(key) {
  return docTemplates[key].sections.flatMap(section => [
    { type: "heading", props: { level: 2 }, content: section },
    { type: "paragraph" },
  ])
}
