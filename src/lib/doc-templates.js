export const docTemplates = {
  blank: { name: "Halaman kosong", sections: [] },
  api: { name: "Dokumentasi API", sections: ["1. Document History", "2. Overview Modul", "3. Detail Endpoint", "4. Error Code Reference"] },
  architecture: { name: "Arsitektur sistem", sections: ["Ringkasan", "Komponen", "Alur data", "Dependensi"] },
  sop: { name: "SOP", sections: ["Tujuan", "Prasyarat", "Langkah-langkah", "Verifikasi"] },
}

function heading(content, level = 2) {
  return { type: "heading", props: { level }, content }
}

function paragraph(content) {
  return { type: "paragraph", content }
}

function table(rows, headerRows = 1) {
  return {
    type: "table",
    content: { type: "tableContent", headerRows, rows: rows.map(cells => ({ cells })) },
  }
}

function jsonPayload() {
  return { type: "codeBlock", props: { language: "json" }, content: '{\n  "[nama_field]": "[nilai]"\n}' }
}

function apiTemplateBlocks() {
  return [
    paragraph("[Nama Repository]"),
    table([
      ["Versi Dokumen", "1.0"],
      ["Tanggal Pembuatan", "[DD/MM/YYYY]"],
      ["Nama Departemen", "IT Business Acquisition Solution"],
      ["Status Dokumen", "[Draft / Final]"],
    ], 0),
    heading(docTemplates.api.sections[0]),
    paragraph("Tabel berikut mencatat seluruh riwayat perubahan dokumen ini. Setiap pembaruan, baik penambahan service, perubahan request/response, maupun perbaikan."),
    table([
      ["Versi", "Tanggal", "Deskripsi Perubahan", "PIC"],
      ["1.0", "[DD/MM/YYYY]", "[Isi deskripsi perubahan pada modul/service terkait]", "[Nama PIC]"],
      ["", "", "", ""],
    ]),
    heading(docTemplates.api.sections[1]),
    paragraph("Bagian ini menjelaskan gambaran umum modul, termasuk tujuan dari service yang ada di dalamnya."),
    heading("2.1 Deskripsi Repository", 3),
    paragraph("[Tuliskan deskripsi singkat tentang modul ini.]"),
    heading("2.2 Spesifikasi Teknis", 3),
    paragraph("Versi teknologi dan konfigurasi deployment service saat ini (current version)."),
    table([
      ["Nama Repository", "JDK", "Spring Boot", "Deploy", "App Server", "Base Image"],
      ["[nama_service]", "[1.8 (8)]", "[versi]", "[Container]", "[tomcat]", "[image]"],
    ]),
    heading("2.3 Daftar Endpoint", 3),
    table([
      ["No", "Nama Endpoint", "Tipe", "HTTP Method", "Broker"],
      ["1", "[nama_endpoint]", "[Publisher / Subscriber / REST API]", "[Tidak berlaku untuk Publisher/Subscriber]", "[Kafka / AMQ / -]"],
      ["", "", "", "", ""],
    ]),
    heading(docTemplates.api.sections[2]),
    paragraph("Setiap endpoint dalam modul dijelaskan lengkap beserta request dan response (payload) beserta contoh JSON-nya. Salin seluruh blok Endpoint 1 untuk setiap endpoint berikutnya."),
    heading("Endpoint 1", 3),
    paragraph("Nama Endpoint: [....]"),
    paragraph("Endpoint ini digunakan untuk […]."),
    paragraph("Informasi Endpoint:"),
    table([
      ["Item", "Keterangan"],
      ["Tipe Service", "[REST API / Publisher / Subscriber]"],
      ["Endpoint / Topic / Queue", "[Endpoint (URL) atau Topic/Queue (tujuan untuk Publisher, sumber untuk Subscriber)]"],
      ["HTTP Method", "[Tidak berlaku untuk Publisher/Subscriber]"],
      ["Broker", "[Kafka / AMQ]"],
      ["Format Data", "[contoh: JSON]"],
      ["Pemicu (Trigger)", "[contoh: status berubah menjadi Return]"],
    ]),
    paragraph([{ type: "text", text: "Request", styles: { bold: true } }]),
    paragraph("Request Payload (JSON):"),
    jsonPayload(),
    paragraph("Keterangan Field:"),
    table([
      ["Field", "Tipe Data", "Wajib", "Keterangan"],
      ["[Masukkan nama field]", "[tipe data]", "[Ya/Tidak]", "[Masukkan keterangan field]"],
      ["", "", "", ""],
    ]),
    paragraph([{ type: "text", text: "Response", styles: { bold: true } }]),
    paragraph("Success Response:"),
    jsonPayload(),
    paragraph("Keterangan Field:"),
    table([
      ["Field", "Tipe Data", "Keterangan"],
      ["[Masukkan nama field]", "[tipe data]", "[Masukkan keterangan field]"],
      ["", "", ""],
    ]),
    paragraph("Failed Response:"),
    jsonPayload(),
    heading("Endpoint 2", 3),
    paragraph("Nama Endpoint: [......]"),
    paragraph("[Salin seluruh blok Endpoint 1 (informasi endpoint, request, response, dan contoh JSON) untuk endpoint ini dan endpoint berikutnya.]"),
    heading(docTemplates.api.sections[3]),
    paragraph("Tabel berikut adalah kamus semua kode error yang mungkin dikembalikan oleh service dalam modul ini. Digunakan sebagai referensi saat menangani error di aplikasi."),
    table([
      ["Kode HTTP", "Kode Error", "Pesan", "Solusi / Tindakan"],
      ["200", "SUCCESS", "Request berhasil diproses", "-"],
      ["400", "BAD_REQUEST", "Format atau data request tidak valid", "Periksa field yang dikirim"],
      ["401", "UNAUTHORIZED", "Token tidak valid atau tidak disertakan", "Login ulang untuk mendapatkan token baru"],
      ["403", "FORBIDDEN", "Tidak memiliki hak akses", "Hubungi admin untuk hak akses"],
      ["404", "NOT_FOUND", "Data yang diminta tidak ditemukan", "Periksa ID atau parameter yang dikirim"],
      ["409", "CONFLICT", "Data sudah ada / duplikasi", "Gunakan data yang berbeda"],
      ["422", "UNPROCESSABLE", "Data valid tapi tidak bisa diproses", "Periksa nilai field yang dikirim"],
      ["429", "TOO_MANY_REQUESTS", "Terlalu banyak request dalam waktu singkat", "Tunggu beberapa saat lalu coba lagi"],
      ["500", "SERVER_ERROR", "Kesalahan internal pada server", "Hubungi tim backend / support"],
      ["503", "SERVICE_UNAVAILABLE", "Layanan sedang tidak tersedia / maintenance", "Coba lagi nanti"],
    ]),
  ]
}

export function templateBlocks(key) {
  if (key === "api") return apiTemplateBlocks()
  return docTemplates[key].sections.flatMap(section => [
    { type: "heading", props: { level: 2 }, content: section },
    { type: "paragraph" },
  ])
}
